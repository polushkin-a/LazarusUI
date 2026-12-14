import type { CSSProperties, ReactNode } from 'react'
import { type Theme, TileStateContext } from '@lazarus-ui/native'
import { BarWidget, OffVeil } from '@lazarus-ui/tiles'
import {
  arrowPos,
  DropGhost,
  EDGES,
  EditOutline,
  FocusRing,
  Icon,
  padPos,
  PressVeil,
  RemoveBadge,
  ResizeArrow,
  ResizePad,
  SelectedRing,
  SizeChip,
  UndoBar,
} from '@lazarus-ui/web'
import { box, px } from '../kit'
import { STATES, type StateSpec, WRAP } from '../states'

const W = px(2)
const H = px(1)
const B = box(2, 1)
const abs = (p: { left: number; top: number }, z = 5): CSSProperties => ({ position: 'absolute', ...p, zIndex: z })

const Cursor = ({ icon, left, top }: { icon: string; left: number; top: number }) => (
  <div
    style={{
      position: 'absolute',
      left,
      top,
      zIndex: 9,
      pointerEvents: 'none',
      filter: 'drop-shadow(0 1px 3px rgba(0,0,0,.5))',
    }}
  >
    <Icon name={icon} size={26} color="var(--on)" />
  </div>
)
const Pads = ({ skip }: { skip?: string }) => (
  <>
    {EDGES.filter((e) => e !== skip).map((e) => (
      <div key={e} style={abs(padPos(e, W, H))}>
        <ResizePad edge={e} live={e === 'e' || e === 's'} />
      </div>
    ))}
  </>
)

function chrome(id: string): { under?: ReactNode; over?: ReactNode } {
  switch (id) {
    case 'hover':
      return { over: <Cursor icon="arrow_selector_tool" left={120} top={40} /> }
    case 'focus':
      return { over: <FocusRing /> }
    case 'edit':
      return {
        over: (
          <>
            <EditOutline />
            <RemoveBadge />
          </>
        ),
      }
    case 'editHot':
      return {
        over: (
          <>
            <RemoveBadge hot />
            <Cursor icon="arrow_selector_tool" left={-4} top={4} />
          </>
        ),
      }
    case 'selected':
    case 'arrows':
      return {
        over: (
          <>
            <SelectedRing />
            <RemoveBadge />
            <SizeChip label="2×1" />
            <Pads skip={id === 'arrows' ? 'e' : undefined} />
            {id === 'arrows' ? (
              <>
                <div style={abs(arrowPos('e', true, W, H), 6)}>
                  <ResizeArrow edge="e" grow />
                </div>
                <div style={abs(arrowPos('e', false, W, H), 6)}>
                  <ResizeArrow edge="e" grow={false} />
                </div>
              </>
            ) : null}
          </>
        ),
      }
    case 'resizeOk':
      return {
        under: <DropGhost width={px(3)} height={H} ok label="3×1" />,
        over: (
          <>
            <SelectedRing />
            <div style={abs(arrowPos('e', true, px(3) - 32, H), 6)}>
              <ResizeArrow edge="e" grow />
            </div>
            <Cursor icon="pan_tool" left={246} top={42} />
          </>
        ),
      }
    case 'resizeNo':
      return { under: <DropGhost width={W} height={px(2)} ok={false} label="No room" />, over: <SelectedRing /> }
    case 'dragOk':
    case 'dragNo':
      return {
        under: (
          <div style={{ position: 'absolute', left: 90 }}>
            <DropGhost width={W} height={H} ok={id === 'dragOk'} label={id === 'dragOk' ? '2×1' : 'No room'} />
          </div>
        ),
        over: id === 'dragOk' ? <Cursor icon="pan_tool" left={170} top={22} /> : undefined,
      }
    case 'removed':
      return {
        over: (
          <div style={{ position: 'absolute', top: H + 14, left: '50%', transform: 'translateX(-50%)' }}>
            <UndoBar label="CPU temp removed" onUndo={() => {}} />
          </div>
        ),
      }
    default:
      return {}
  }
}

function Stage({ t, s }: { t: Theme; s: StateSpec }) {
  const w = WRAP[s.id] ?? {}
  const c = chrome(s.id)
  const tile =
    s.id === 'alert' ? (
      <BarWidget t={t} box={B} label="GPU hotspot" value={96} unit="°C" warn={75} crit={85} />
    ) : s.id === 'disabled' ? (
      <OffVeil t={t} box={B} label="Telemetry off">
        <BarWidget t={t} box={B} label="CPU temp" value={62} unit="°C" warn={75} crit={85} />
      </OffVeil>
    ) : (
      <BarWidget t={t} box={B} label="CPU temp" value={62} unit="°C" warn={75} crit={85} />
    )
  return (
    <div style={{ position: 'relative', width: W, height: H }}>
      {c.under ? <div style={{ position: 'absolute', left: 0, top: 0 }}>{c.under}</div> : null}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 24,
          opacity: w.opacity ?? 1,
          transform: `translate(${w.tx ?? 0}px, ${w.ty ?? 0}px) scale(${w.scale ?? 1}) rotate(${w.rotate ?? 0}deg)`,
          boxShadow: w.lift ? '0 18px 40px rgba(0,0,0,.35)' : undefined,
        }}
      >
        <TileStateContext.Provider value={{ hover: s.id === 'hover' }}>{tile}</TileStateContext.Provider>
        {s.id === 'pressed' ? <PressVeil /> : null}
      </div>
      {c.over}
    </div>
  )
}

/** The 15 canon states drawn with the DOM chrome (around a tile rendered through react-native-web). */
export function StatesDom({ t }: { t: Theme }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '40px 34px', padding: '22px 14px 6px' }}>
      {STATES.map((s) => (
        <div key={s.id} style={{ width: s.wide ? 290 : 200, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Stage t={t} s={s} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: s.below ?? 0 }}>
            <span style={{ font: '700 13px var(--font-ui)', color: 'var(--on)' }}>{s.name}</span>
            <span style={{ font: '400 12px/1.4 var(--font-ui)', color: 'var(--on-var)' }}>{s.desc}</span>
            <span style={{ font: '400 11px/1.45 var(--font-mono)', color: 'var(--on-var)', marginTop: 2 }}>
              {s.spec}
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}
