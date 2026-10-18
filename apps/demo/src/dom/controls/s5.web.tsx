import { useState } from 'react'
import { Icon } from '@lazarus-ui/web'
import { Sec, Lane, Col, SubLabel } from './kit.web'
import {
  Badge,
  StatusDot,
  Toast,
  Tooltip,
  Progress,
  WaveProgress,
  Loader,
  Skeleton,
  Button,
  IconButton,
} from '@lazarus-ui/web'

const mono = { fontFamily: 'var(--font-mono)' as const }

// Gallery sections 21–24: icons/labels/badges, toasts, tooltip, progress.
export function S5() {
  const [toasts, setToasts] = useState<
    { id: number; level: 'info' | 'ok' | 'warn' | 'crit'; title: string; text: string }[]
  >([])
  const fire = () => {
    const pick = [
      { level: 'info' as const, title: 'Phone paired', text: 'Pixel 9 will get layout changes live.' },
      { level: 'ok' as const, title: 'Plugin installed', text: 'Spotify 1.4 is ready to set up.' },
      { level: 'warn' as const, title: 'Moved to page 2', text: 'No room for a 4×2 here.' },
      { level: 'crit' as const, title: "Couldn't launch", text: 'cs2.exe was not found.' },
    ]
    const t = pick[Math.floor(Math.random() * pick.length)]
    const id = Date.now()
    setToasts((ts) => [{ id, ...t }, ...ts].slice(0, 4))
    setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), 5000)
  }
  return (
    <>
      <Sec
        n="21"
        title="Icons, labels & badges"
        desc="Material-style glyphs from the shared icon set, status colours, chips; typographic labels; count pills and tinted status badges."
      >
        <Lane $end>
          {[18, 20, 24, 29, 36].map((s) => (
            <Col key={s} cap={`${s}`}>
              <Icon name="thermostat" size={s} color="var(--on)" />
            </Col>
          ))}
          <Col cap="status colours">
            <div style={{ display: 'flex', gap: 12 }}>
              {(
                [
                  ['mic', 'on'],
                  ['mic', 'on-var'],
                  ['mic', 'primary'],
                  ['mic_off', 'crit'],
                  ['check_circle', 'ok'],
                  ['warning', 'warn'],
                ] as const
              ).map(([ic, c]) => (
                <Icon key={c} name={ic} size={24} color={`var(--${c})`} />
              ))}
            </div>
          </Col>
          <Col cap="icon chips 36 · r12">
            <div style={{ display: 'flex', gap: 10 }}>
              {[
                ['bolt', 'pc', 'on-pc'],
                ['mic_off', 'crit-c', 'crit'],
                ['check', 'ok-c', 'ok'],
                ['memory', 's3', 'on'],
              ].map(([ic, bg, fg]) => (
                <div
                  key={ic}
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 12,
                    background: `var(--${bg})`,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <Icon name={ic} size={20} color={`var(--${fg})`} />
                </div>
              ))}
            </div>
          </Col>
        </Lane>
        <SubLabel>Labels</SubLabel>
        <Lane $end>
          <Col cap="section · 12/700 upper">
            <span
              style={{
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: '.08em',
                textTransform: 'uppercase',
                color: 'var(--on-var)',
              }}
            >
              Telemetry engine
            </span>
          </Col>
          <Col cap="field · required">
            <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--on)' }}>
              Polling interval<span style={{ color: 'var(--crit)' }}> *</span>
            </span>
          </Col>
          <Col cap="helper">
            <span style={{ fontSize: 12, color: 'var(--on-var)' }}>Lower is smoother, uses more CPU</span>
          </Col>
          <Col cap="error">
            <span style={{ fontSize: 12, color: 'var(--crit)', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Icon name="error" size={15} color="var(--crit)" />
              Must be 100–2000
            </span>
          </Col>
          <Col cap="value · mono 700">
            <span style={{ ...mono, fontSize: 26, fontWeight: 700, letterSpacing: '-0.06em', color: 'var(--on)' }}>
              62<span style={{ fontSize: '.5em', color: 'var(--on-var)', letterSpacing: 0 }}>°C</span>
            </span>
          </Col>
          <Col cap="path · mono 11">
            <span style={{ ...mono, fontSize: 11, color: 'var(--on-var)' }}>hardware.gpu.load.d3d</span>
          </Col>
        </Lane>
        <SubLabel>Badges & status</SubLabel>
        <Lane>
          <Col cap="count">
            <Badge tone="pc" mono compact>
              9
            </Badge>
          </Col>
          <Col cap="alert">
            <Badge tone="alert" mono compact>
              3
            </Badge>
          </Col>
          <Col cap="ok">
            <Badge tone="ok" icon="circle">
              Connected
            </Badge>
          </Col>
          <Col cap="warn">
            <Badge tone="warn" icon="sync">
              Reconnecting
            </Badge>
          </Col>
          <Col cap="crit">
            <Badge tone="crit" icon="cloud_off">
              Offline
            </Badge>
          </Col>
          <Col cap="stub">
            <Badge tone="warn" icon="construction">
              Not wired yet
            </Badge>
          </Col>
          <Col cap="needs auth">
            <Badge tone="neutral" icon="lock">
              Extra scope
            </Badge>
          </Col>
          <Col cap="tertiary">
            <Badge tone="tertiary" icon="diamond">
              Nitro
            </Badge>
          </Col>
          <Col cap="version">
            <Badge tone="neutral" mono>
              v1.4.2
            </Badge>
          </Col>
          <Col cap="size pill">
            <Badge tone="primary" mono>
              2×1
            </Badge>
          </Col>
          <Col cap="status dot">
            <StatusDot tone="ok">Pixel 9 · online</StatusDot>
          </Col>
        </Lane>
      </Sec>

      <Sec
        n="22"
        title="Toasts"
        desc="An --s3 card bordered by level, icon chip, title and text, a 5 s progress bar and a close. Optional action."
      >
        <Lane>
          <Col cap="info">
            <Toast level="info" title="Phone paired" text="Pixel 9 will get layout changes live." progress={0.64} />
          </Col>
          <Col cap="success · action">
            <Toast
              level="ok"
              title="Tile removed"
              text="Frametime · 4×2"
              progress={0.7}
              action={{ label: 'Undo', onClick: () => {} }}
            />
          </Col>
          <Col cap="warn">
            <Toast level="warn" title="Moved to page 2" text="No room for a 4×2 here." progress={0.82} />
          </Col>
          <Col cap="error">
            <Toast level="crit" title="Couldn't launch" text="cs2.exe was not found." progress={0.2} />
          </Col>
        </Lane>
        <Lane>
          <Button variant="tonal" icon="notifications" onClick={fire}>
            Fire a toast
          </Button>
        </Lane>
        <div
          style={{
            position: 'fixed',
            top: 20,
            right: 20,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            zIndex: 50,
          }}
        >
          {toasts.map((t) => (
            <Toast
              key={t.id}
              level={t.level}
              title={t.title}
              text={t.text}
              auto
              onClose={() => setToasts((ts) => ts.filter((x) => x.id !== t.id))}
            />
          ))}
        </div>
      </Sec>

      <Sec n="23" title="Tooltip" desc="A hovered hint bubble with an optional shortcut keycap.">
        <Lane>
          <Col cap="hover me">
            <Tooltip label="Remove tile" shortcut="Del">
              <IconButton icon="delete" tonal />
            </Tooltip>
          </Col>
        </Lane>
      </Sec>

      <Sec
        n="24"
        title="Progress"
        desc="Determinate and indeterminate bars, a flowing wave, a morphing loader (on its own or on a --pc tile) and a skeleton."
      >
        <Lane $end>
          <Col cap="determinate">
            <Progress value={0.64} />
          </Col>
          <Col cap="indeterminate">
            <Progress />
          </Col>
          <Col cap="wave · playing">
            <WaveProgress />
          </Col>
          <Col cap="loader · morphs">
            <Loader size={22} />
          </Col>
          <Col cap="loading · in --pc tile">
            <Loader container />
          </Col>
          <Col cap="skeleton" w={300}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <Skeleton width="60%" height={18} />
              <Skeleton height={14} />
              <Skeleton width="80%" height={14} />
            </div>
          </Col>
        </Lane>
      </Sec>
    </>
  )
}
