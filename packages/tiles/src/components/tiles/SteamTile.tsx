import type { Theme } from '@lazarus-ui/native'
import { useEffect, useState } from 'react'
import { STEAM_TILE, type SteamTileData, type SteamVM, stCells, steamVM, withText } from '../../engine'
import { SizedTile } from '../SizedTile'
import { useTileText } from '../text'
import { useWidgetFrame } from '../useWidgetFrame'
import type { WidgetBox } from './helpers'

export interface SteamTileProps {
  t: Theme
  box: WidgetBox
  vm: SteamVM
  /** The tile was tapped: the plugin's verb is `vm.tap`. */
  onPress?: () => void
  /** The in-tile action (Resume). */
  onAct?: () => void
  /** Status 2×2: a status was picked. */
  onPick?: (status: string) => void
  /** Friends: a face / row was tapped (its SteamID), or "+N" ('': open the Friends list). */
  onFriend?: (id: string) => void
}

/** A Steam tile from its layout (`steamVM`; canon "Block - Steam Tiles"). */
export function SteamTile({ t, box, vm, onPress, onAct, onPick, onFriend }: SteamTileProps) {
  const frame = useWidgetFrame(STEAM_TILE, box, { vm, cells: stCells(box.width, box.height) })
  const onTap = (id: string) => {
    if (id === 'tile') return onPress?.()
    if (id === 'act') return onAct?.()
    const cut = id.indexOf(':')
    const [what, value] = [id.slice(0, cut), id.slice(cut + 1)]
    if (what === 'status') onPick?.(value)
    else if (what === 'friend') onFriend?.(value)
  }
  return <SizedTile t={t} box={box} frame={frame} onTap={onTap} />
}

/** A clock that ticks once a second while `on`: the running game's session timer. */
function useNow(on: boolean) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!on) return
    const iv = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(iv)
  }, [on])
  return now
}

export interface SteamWidgetProps {
  t: Theme
  box: WidgetBox
  data: SteamTileData
  /** A tap (with the plugin's verb), Resume, or a picked status. */
  onInput?: (verb: string, value?: string) => void
}

/** A Steam plugin tile: lays the payload out for this size (`steamVM`) and draws it. */
export function SteamWidget({ t, box, data, onInput }: SteamWidgetProps) {
  const now = useNow(!!data.startedAt)
  const tx = useTileText()
  const vm = withText(tx, () => steamVM(data, ...stCells(box.width, box.height), box.width, box.height, now))
  return (
    <SteamTile
      t={t}
      box={box}
      vm={vm}
      onPress={() => vm.tap && onInput?.(vm.tap)}
      onAct={() => onInput?.('resume')}
      onPick={(s) => onInput?.('status', s)}
      onFriend={(id) => onInput?.('chat', id)}
    />
  )
}
