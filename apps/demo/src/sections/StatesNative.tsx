import type { ReactNode } from 'react'
import { Text, View } from 'react-native'
import {
  arrowPos,
  DropGhost,
  EDGES,
  EditOutline,
  FocusRing,
  FONT,
  Icon,
  padPos,
  PressVeil,
  RemoveBadge,
  ResizeArrow,
  ResizePad,
  SelectedRing,
  SizeChip,
  type Theme,
  TileStateContext,
  UndoBar,
} from '@lazarus-ui/native'
import { BarWidget, OffVeil } from '@lazarus-ui/tiles'
import { box, px } from '../kit'
import { STATES, type StateSpec, WRAP } from '../states'

const W = px(2)
const H = px(1)
const B = box(2, 1)
const abs = (p: { left: number; top: number }, z = 5) => ({ position: 'absolute' as const, ...p, zIndex: z })

function Cursor({ t, icon, left, top }: { t: Theme; icon: string; left: number; top: number }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left, top, zIndex: 9 }}>
      <Icon name={icon} size={26} color={t.on} />
    </View>
  )
}
function Pads({ t, skip }: { t: Theme; skip?: string }) {
  return (
    <>
      {EDGES.filter((e) => e !== skip).map((e) => (
        <View key={e} style={abs(padPos(e, W, H))}>
          <ResizePad t={t} edge={e} live={e === 'e' || e === 's'} />
        </View>
      ))}
    </>
  )
}

/** Chrome drawn behind (`under`) and over (`over`) the tile for each state. */
function chrome(t: Theme, id: string): { under?: ReactNode; over?: ReactNode } {
  switch (id) {
    case 'hover':
      return { over: <Cursor t={t} icon="arrow_selector_tool" left={120} top={40} /> }
    case 'focus':
      return { over: <FocusRing t={t} /> }
    case 'edit':
      return {
        over: (
          <>
            <EditOutline t={t} />
            <RemoveBadge t={t} />
          </>
        ),
      }
    case 'editHot':
      return {
        over: (
          <>
            <RemoveBadge t={t} hot />
            <Cursor t={t} icon="arrow_selector_tool" left={-4} top={4} />
          </>
        ),
      }
    case 'selected':
    case 'arrows':
      return {
        over: (
          <>
            <SelectedRing t={t} />
            <RemoveBadge t={t} />
            <SizeChip t={t} label="2×1" />
            <Pads t={t} skip={id === 'arrows' ? 'e' : undefined} />
            {id === 'arrows' ? (
              <>
                <View style={abs(arrowPos('e', true, W, H), 6)}>
                  <ResizeArrow t={t} edge="e" grow />
                </View>
                <View style={abs(arrowPos('e', false, W, H), 6)}>
                  <ResizeArrow t={t} edge="e" grow={false} />
                </View>
              </>
            ) : null}
          </>
        ),
      }
    case 'resizeOk':
      return {
        under: <DropGhost t={t} width={px(3)} height={H} ok label="3×1" />,
        over: (
          <>
            <SelectedRing t={t} />
            <View style={abs(arrowPos('e', true, px(3) - 32, H), 6)}>
              <ResizeArrow t={t} edge="e" grow />
            </View>
            <Cursor t={t} icon="pan_tool" left={246} top={42} />
          </>
        ),
      }
    case 'resizeNo':
      return {
        under: <DropGhost t={t} width={W} height={px(2)} ok={false} label="No room" />,
        over: <SelectedRing t={t} />,
      }
    case 'dragOk':
    case 'dragNo':
      return {
        under: (
          <View style={{ position: 'absolute', left: 90 }}>
            <DropGhost t={t} width={W} height={H} ok={id === 'dragOk'} label={id === 'dragOk' ? '2×1' : 'No room'} />
          </View>
        ),
        over: id === 'dragOk' ? <Cursor t={t} icon="pan_tool" left={170} top={22} /> : undefined,
      }
    case 'removed':
      return {
        over: (
          <View style={{ position: 'absolute', top: H + 14, left: -60, right: -60, alignItems: 'center' }}>
            <UndoBar t={t} label="CPU temp removed" onUndo={() => {}} />
          </View>
        ),
      }
    default:
      return {}
  }
}

function Stage({ t, s }: { t: Theme; s: StateSpec }) {
  const w = WRAP[s.id] ?? {}
  const c = chrome(t, s.id)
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
    <View style={{ width: W, height: H }}>
      {c.under ? <View style={{ position: 'absolute', left: 0, top: 0 }}>{c.under}</View> : null}
      <View
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: W,
          height: H,
          borderRadius: 24,
          opacity: w.opacity ?? 1,
          transform: [
            { translateX: w.tx ?? 0 },
            { translateY: w.ty ?? 0 },
            { scale: w.scale ?? 1 },
            { rotate: `${w.rotate ?? 0}deg` },
          ],
          ...(w.lift
            ? {
                shadowColor: '#000',
                shadowOpacity: 0.35,
                shadowRadius: 20,
                shadowOffset: { width: 0, height: 18 },
                elevation: 12,
              }
            : null),
        }}
      >
        <TileStateContext.Provider value={{ hover: s.id === 'hover' }}>{tile}</TileStateContext.Provider>
        {s.id === 'pressed' ? <PressVeil t={t} /> : null}
      </View>
      {c.over}
    </View>
  )
}

/** The 15 canon states drawn with the React Native chrome. */
export function StatesNative({ t }: { t: Theme }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 34, padding: 14, paddingTop: 22 }}>
      {STATES.map((s) => (
        <View key={s.id} style={{ width: s.wide ? 290 : 200, gap: 12 }}>
          <Stage t={t} s={s} />
          <View style={{ gap: 2, marginTop: s.below ?? 0 }}>
            <Text style={{ fontFamily: FONT.uiBold, fontSize: 13, fontWeight: '700', color: t.on }}>{s.name}</Text>
            <Text style={{ fontFamily: FONT.ui, fontSize: 12, lineHeight: 17, color: t.onVar }}>{s.desc}</Text>
            <Text style={{ fontFamily: FONT.monoReg, fontSize: 11, color: t.onVar, marginTop: 2 }}>{s.spec}</Text>
          </View>
        </View>
      ))}
    </View>
  )
}
