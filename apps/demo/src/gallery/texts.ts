// The gallery's text modes: the library's English dictionary as is, a partial Russian override (demo text: it shows
// how an app swaps in its own words through `TileTextProvider`), and a pseudo-locale that brackets every word the
// dictionary gives a tile — any word left unbracketed on a tile isn't from the dictionary.
import { TILE_TEXT, type TileText, type TileTextOver } from '@lazarus-ui/tiles/engine'

export const TEXT_MODES = ['English', 'Русский', 'Pseudo'] as const
export type TextMode = (typeof TEXT_MODES)[number]

const mark = (s: string) => `[${s}]`

/** A dictionary value with every string it gives bracketed: strings, lists, groups, and what a phrase returns. */
export function pseudoOf<V>(v: V): V {
  if (typeof v === 'string') return mark(v) as V
  if (typeof v === 'function')
    return ((...a: unknown[]) => {
      const r = (v as (...a: unknown[]) => unknown)(...a)
      return typeof r === 'string' ? mark(r) : r
    }) as V
  if (Array.isArray(v)) return v.map(pseudoOf) as V
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, pseudoOf(x)])) as V
  return v
}

/** The whole dictionary in the pseudo-locale. */
export const PSEUDO: TileText = pseudoOf(TILE_TEXT)

/** Demo text: a part of the dictionary in Russian, the rest left to the library's English. */
export const RU: TileTextOver = {
  tooSmall: 'Мало места',
  moreRoom: 'больше места',
  needs: (name, need) => `${name}: нужно ${need}`,
  needsOnly: (need) => `Нужно ${need}`,
  max: 'макс',
  setUp: 'Настроить',
  lyricsLoading: 'Загружаем текст…',
  lyricsNone: 'Для этого трека нет текста',
  feedTitle: 'Уведомления',
  feedEmpty: 'Пока пусто',
  feedNew: (n) => `${n} новых`,
  playing: 'ИГРАЕТ',
  paused: 'ПАУЗА',
  nothingPlaying: 'Ничего не играет',
  upNext: 'Далее',
  upNextCaps: 'ДАЛЕЕ',
  queueEmpty: 'Очередь пуста',
  noPlaylists: 'Нет плейлистов',
  showPlaylists: 'Показать мои плейлисты',
  you: 'Вы',
  voice: 'Голос',
  notInVoice: 'Вы не в голосовом канале',
  joinChannel: (ch) => `Войти в ${ch}`,
  moreN: (n) => `ещё ${n}`,
  speaking: (names, you) =>
    names.length === 1 ? `${names[0]} ${you ? 'говорите' : 'говорит'}` : `Говорят: ${names.length}`,
  muted: 'Без звука',
  connecting: 'Подключение…',
  waveClosed: 'Wave Link закрыт',
  onlineN: (n) => `${n} в сети`,
  status: { online: 'В сети', ingame: 'В игре', away: 'Нет на месте', offline: 'Не в сети' },
  allOffline: 'Все не в сети',
  cond: { clear: 'Ясно', partly: 'Переменная облачность', overcast: 'Пасмурно', rain: 'Дождь', snow: 'Снег' },
  feels: 'Ощущается',
  humidity: 'Влажность',
  wind: 'Ветер',
  rain: 'Дождь',
  sunrise: 'Восход',
  sunset: 'Закат',
  now: 'Сейчас',
  setCity: 'Укажите город',
  offline: 'Нет сети',
}

/** The words a text mode gives the tiles. */
export const textFor = (m: TextMode): TileTextOver | null => (m === 'Русский' ? RU : m === 'Pseudo' ? PSEUDO : null)
