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
} from '@lazarus-ui/web'
import styled, { keyframes } from 'styled-components'
import { GROUPS, PAGES } from '../content'
import { Code } from '../live/Live'
import { href } from '../router'
import { useSite } from '../site'
import { Playground } from './Playground'

const rise = keyframes`from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; }`
const Section = styled.section`
  max-width: 1200px;
  margin: 0 auto;
  padding: 72px 24px;
`
const Hero = styled(Section)`
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
  gap: 56px;
  align-items: center;
  padding-top: 64px;
  @media (max-width: 920px) {
    grid-template-columns: minmax(0, 1fr);
  }
  & > * {
    animation: ${rise} 0.7s var(--sp-def, ease) both;
  }
  & > *:nth-child(2) {
    animation-delay: 0.12s;
  }
`
const Glow = styled.div`
  position: absolute;
  inset: -120px 0 auto;
  height: 620px;
  pointer-events: none;
  background:
    radial-gradient(40% 50% at 20% 30%, color-mix(in srgb, var(--primary) 22%, transparent), transparent 70%),
    radial-gradient(35% 45% at 80% 20%, color-mix(in srgb, var(--tertiary) 18%, transparent), transparent 70%);
  filter: blur(10px);
  z-index: 0;
`
const Headline = styled.h1`
  margin: 18px 0 18px;
  font: 800 clamp(2.6rem, 6vw, 4.6rem) / 1.02 var(--font-ui);
  letter-spacing: -0.045em;
  color: var(--on);
  & em {
    font-style: normal;
    background: linear-gradient(100deg, var(--primary), var(--tertiary));
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }
`
const Lead = styled.p`
  margin: 0 0 28px;
  font: 400 clamp(1rem, 1.6vw, 1.2rem) / 1.6 var(--font-ui);
  color: var(--on-var);
  max-width: 56ch;
`
const Card = styled.div`
  border-radius: 28px;
  background: var(--s1);
  box-shadow:
    0 0 0 1px color-mix(in srgb, var(--outline) 70%, transparent),
    0 30px 80px -30px color-mix(in srgb, var(--primary) 35%, rgba(0, 0, 0, 0.6));
  padding: 22px;
`
const Swatch = styled.button<{ $a: string; $b: string; $on: boolean }>`
  width: 34px;
  height: 34px;
  flex: none;
  border-radius: 50%;
  border: none;
  cursor: pointer;
  background: ${(p) => p.$a};
  box-shadow:
    inset 0 0 0 5px ${(p) => p.$b},
    0 0 0 ${(p) => (p.$on ? '3px var(--bg), 0 0 0 5px var(--on)' : '0 transparent')};
  transition: transform 0.3s var(--sp-fast);
  &:hover {
    transform: scale(1.12);
  }
`
const Feature = styled.div`
  padding: 24px;
  border-radius: 24px;
  background: var(--s1);
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--outline) 60%, transparent);
`
const Tile = styled.a`
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 18px;
  border-radius: 20px;
  background: var(--s1);
  text-decoration: none;
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--outline) 60%, transparent);
  transition:
    transform 0.36s var(--sp-fast),
    background-color 0.2s;
  &:hover {
    transform: translateY(-3px);
    background: var(--s2);
  }
`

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
              Gaming PC
            </Text>
            <Text as="p" variant="subtitle">
              Performance
            </Text>
          </Stack>
          <StatusDot pulse>Live</StatusDot>
        </Row>
        <Grid columns={3} gap={10}>
          {[
            ['CPU', '62°', 0.62],
            ['GPU', '71°', 0.71],
            ['RAM', '58%', 0.58],
          ].map(([k, v, p]) => (
            <Stack key={k as string} gap={8} padding={14} bg="s2" radius={18}>
              <Text variant="overline" tone="muted">
                {k}
              </Text>
              <Text variant="value">{v}</Text>
              <Progress value={p as number} width="100%" thickness={5} />
            </Stack>
          ))}
        </Grid>
        <Segmented
          fullWidth
          defaultValue="bal"
          options={[
            { value: 'quiet', label: 'Quiet', icon: 'mode_fan' },
            { value: 'bal', label: 'Balanced' },
            { value: 'turbo', label: 'Turbo', icon: 'bolt' },
          ]}
        />
        <Slider label="Fan curve" defaultValue={64} format={(v) => `${v}%`} />
        <Toggle title="Overlay in games" sub="Ctrl+Shift+O" defaultOn card />
        <Row gap={10}>
          <Button flex={1} icon="rocket_launch">
            Boost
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
              Lazarus UI is a themeable React component library — 45+ controls, layout primitives and a paged
              drag-and-drop tile grid — that renders the same on the web and on a phone. Every colour, size, unit and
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
              <Code lang="tsx">{`import { Button } from '@lazarus-ui/web/buttons'\n\n<Button icon="bolt" width="100%" color="tertiary">Boost</Button>`}</Code>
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
                $a={p.swatch}
                $b={p.swatch2}
                $on={p.name === palette}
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
                color="var(--on-pc)"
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
