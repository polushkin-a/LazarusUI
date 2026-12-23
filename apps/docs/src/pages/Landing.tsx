// The landing page: a hero with a live showcase, the palette strip that re-themes the whole site, the selling points,
// a customization playground and the component gallery.
import {
  Badge,
  Button,
  Grid,
  Icon,
  PALETTE_LIST,
  Progress,
  Row,
  Segmented,
  Slider,
  Stack,
  StatusDot,
  Text,
  Toggle,
  View,
} from '@vessel-ui/web'
import type { CSSProperties } from 'react'
import { el } from '../el'
import { GROUPS, PAGES } from '../content'
import { Code } from '../live/Live'
import { href } from '../router'
import { useSite } from '../site'
import { Playground } from './Playground'

const Section = el('section', 'site-section')
const Hero = el('section', 'site-section site-hero')
const Glow = el('div', 'site-glow')
const Headline = el('h1', 'site-headline')
const Lead = el('p', 'site-lead')
const Card = el('div', 'site-card')
const Swatch = el('button', 'site-swatch')
const Feature = el('div', 'site-feature')
const Tile = el('a', 'site-tile')

const FEATURES: [string, string, string][] = [
  [
    'smartphone',
    'One design, two renderers',
    'The same components for React DOM and React Native, decided by one pure TypeScript engine.',
  ],
  [
    'tune',
    'Every size is a token',
    'Numbers, any CSS unit, flex props, three global knobs and per-component variables.',
  ],
  [
    'contrast',
    '23 oklch palettes',
    'Dark and light, derived from four numbers each — or from your own seed with createTheme.',
  ],
  [
    'widgets',
    'Import one at a time',
    'One module per component, subpath exports and sideEffects: false — ship only what you use.',
  ],
  [
    'keyboard',
    'Keyboard & screen readers',
    'Real roles, focus rings and arrow-key navigation on selects, tabs, menus and sliders.',
  ],
  [
    'verified_user',
    'Tested engine',
    '390+ tests; the core engine is held to 100% coverage — every drop, resize and page flip.',
  ],
]

function Showcase() {
  return (
    <Card>
      <Stack gap={18}>
        <Row justify="space-between">
          <Stack gap={2}>
            <Text variant="overline" tone="muted">
              Workspace
            </Text>
            <Text as="p" variant="subtitle">
              Usage
            </Text>
          </Stack>
          <StatusDot pulse>Live</StatusDot>
        </Row>
        <Grid columns={3} gap={10}>
          {[
            ['Storage', '62%', 0.62],
            ['Traffic', '71%', 0.71],
            ['Seats', '58%', 0.58],
          ].map(([k, v, p]) => (
            <Stack key={k as string} gap={8} padding={14} bg="s2" radius={18}>
              <Text variant="overline" tone="muted">
                {k}
              </Text>
              <Text variant="metricNum">{v}</Text>
              <Progress value={p as number} width="100%" thickness={5} />
            </Stack>
          ))}
        </Grid>
        <Segmented
          fullWidth
          defaultValue="week"
          options={[
            { value: 'day', label: 'Day', icon: 'schedule' },
            { value: 'week', label: 'Week' },
            { value: 'month', label: 'Month', icon: 'calendar_month' },
          ]}
        />
        <Slider label="Usage alert" defaultValue={64} format={(v) => `${v}%`} />
        <Toggle title="Weekly report" sub="Every Monday, 9:00" defaultOn card />
        <Row gap={10}>
          <Button flex={1} icon="rocket_launch">
            Upgrade
          </Button>
          <Button flex={1} variant="tonal" icon="restart_alt">
            Reset
          </Button>
        </Row>
      </Stack>
    </Card>
  )
}

export function Landing() {
  const { palette, setPalette } = useSite()
  return (
    <>
      <div style={{ position: 'relative', overflow: 'hidden' }}>
        <Glow />
        <Hero style={{ position: 'relative', zIndex: 1 }}>
          <div>
            <Row gap={8} wrap>
              <Badge tone="pc" icon="auto_awesome">
                React 19 · DOM + Native
              </Badge>
              <Badge mono>v0.1</Badge>
            </Row>
            <Headline>
              One design.
              <br />
              <em>Two renderers.</em>
            </Headline>
            <Lead>
              VesselUI is a themeable React component library — 45+ controls, layout primitives and a paged
              drag-and-drop grid — that renders the same on the web and in React Native. Every colour, size, unit and
              font is yours to change.
            </Lead>
            <Row gap={12} wrap>
              <Button size="default" iconEnd="arrow_forward" onClick={() => (location.hash = '/docs/getting-started')}>
                Get started
              </Button>
              <Button variant="tonal" icon="widgets" onClick={() => (location.hash = '/components/button')}>
                Components
              </Button>
              <Button variant="outlined" icon="tune" onClick={() => (location.hash = '/docs/customization')}>
                Customization
              </Button>
            </Row>
            <View margin="28px 0 0" maxWidth={520}>
              <Code lang="tsx">{`import { Button } from '@vessel-ui/web/buttons'\n\n<Button icon="bolt" width="100%" color="tertiary">Boost</Button>`}</Code>
            </View>
          </div>
          <Showcase />
        </Hero>
      </div>

      <Section style={{ paddingTop: 24 }}>
        <Stack gap={14} align="center">
          <Text variant="overline" tone="muted">
            Pick a palette — the whole site follows
          </Text>
          <Row gap={10} wrap justify="center" maxWidth={760}>
            {PALETTE_LIST.map((p) => (
              <Swatch
                key={p.name}
                style={{ '--site-a': p.swatch, '--site-b': p.swatch2 } as CSSProperties}
                title={p.label}
                aria-label={p.label}
                aria-pressed={p.name === palette}
                onClick={() => setPalette(p.name)}
              />
            ))}
          </Row>
        </Stack>
      </Section>

      <Section>
        <Text as="h2" variant="title" size="clamp(1.8rem, 3.5vw, 2.6rem)" align="center">
          Built to be bent
        </Text>
        <Text tone="muted" align="center" size={17} style={{ margin: '12px auto 40px', maxWidth: '60ch' }}>
          A design canon you can keep — or take apart, one token at a time.
        </Text>
        <Grid minColumnWidth={300} gap={16}>
          {FEATURES.map(([icon, title, text]) => (
            <Feature key={title}>
              <View
                display="grid"
                width={44}
                height={44}
                radius={14}
                bg="pc"
                color="var(--vsl-on-pc)"
                style={{ placeItems: 'center' }}
              >
                <Icon name={icon} size={22} />
              </View>
              <Text as="h3" variant="subtitle" style={{ margin: '16px 0 6px' }}>
                {title}
              </Text>
              <Text tone="muted">{text}</Text>
            </Feature>
          ))}
        </Grid>
      </Section>

      <Section id="playground">
        <Text as="h2" variant="title" size="clamp(1.8rem, 3.5vw, 2.6rem)" align="center">
          Customize everything
        </Text>
        <Text tone="muted" align="center" size={17} style={{ margin: '12px auto 40px', maxWidth: '62ch' }}>
          A seed hue, three knobs and a font — the preview is a <code>ThemeScope</code>, and the code below it is what
          you would write.
        </Text>
        <Playground />
      </Section>

      <Section>
        <Text as="h2" variant="title" size="clamp(1.8rem, 3.5vw, 2.6rem)" align="center" style={{ marginBottom: 40 }}>
          Components
        </Text>
        <Stack gap={32}>
          {GROUPS.map((g) => {
            const pages = PAGES.filter((p) => p.group === g)
            if (!pages.length) return null
            return (
              <Stack key={g} gap={12}>
                <Text variant="overline" tone="muted">
                  {g}
                </Text>
                <Grid minColumnWidth={240} gap={12}>
                  {pages.map((p) => (
                    <Tile key={p.slug} href={href(`/components/${p.slug}`)}>
                      <Text as="h3" variant="subtitle">
                        {p.title}
                      </Text>
                      <Text variant="caption" tone="muted" truncate={2}>
                        {p.summary}
                      </Text>
                    </Tile>
                  ))}
                </Grid>
              </Stack>
            )
          })}
        </Stack>
      </Section>
    </>
  )
}
