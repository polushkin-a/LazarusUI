# Lazarus UI

Тайлы, контролы и постраничная drag-and-drop сетка тайлов — **один дизайн, два рендерера**: React Native
(iOS / Android / react-native-web) и React DOM. Обе стороны принимают решения одним чистым движком, поэтому
перенос, ресайз и перелистывание страницы приземляются одинаково на телефоне и на десктопе.

Вынесено из [Lazarus](https://github.com/polushkin-a/Lazarus) (дашборд игрового ПК: Windows-сервер + мобильный
клиент) и развивается отдельно как UI-библиотека. Канон дизайна — «Gaming PC Mobile Dashboard» (Claude Design v2:
Components / All tiles / Tiles / Design System).

```
packages/
  core/     @lazarus-ui/core     чистый TS: палитры → тема, сетка, коллизии, страницы, snap/resize, геометрия хрома, иконки, web-CSS
  native/   @lazarus-ui/native   React Native: тайлы, хром тайла, ~40 контролов (близнецы DOM), GridView (жесты) + usePager
  web/      @lazarus-ui/web      React DOM: те же ~40 контролов, DOM-хром, GridCanvas (мышь)
apps/
  demo/     @lazarus-ui/demo     Expo-приложение: все возможности, RN и DOM бок о бок (web) / RN (телефон)
  docs/     @lazarus-ui/docs     сайт документации и лендинг (Vite): живые примеры, таблицы API, плейграунд темы
docs/                            гайды: getting started, кастомизация, темы, ревью репозитория (REVIEW.md)
```

**Документация:** `npm run docs` — сайт с живыми редактируемыми примерами каждого DOM-компонента, таблицами пропсов
из исходников и плейграундом темы; `npm run docs:build` — статическая сборка в `apps/docs/dist` (GitHub Pages:
`.github/workflows/docs.yml`). Гайды — в [`docs/`](docs/README.md).

`native` и `web` реэкспортируют `core`, так что приложение импортирует всё из одного пакета.

---

## Быстрый старт

### Демо

```bash
npm install
npm run demo          # web: http://localhost:8790 — каждая страница показывает React Native и React DOM рядом
npm run demo:native   # Expo dev server: открыть на телефоне (Expo Go / dev build) — RN-половина
```

Страницы демо: **Overview · Theme** (23 палитры, токены в RN и как CSS-переменные) · **Tiles** (каждый тайл во всех
размерах и состояниях) · **Tile states** (15 канонических состояний хрома, RN и DOM) · **Grid & DnD** (одна и та же
4×8 доска на `GridView` и `GridCanvas`: перенос, коллизии, ресайз стрелками, страницы — маленькие точки и большая
`PageStrip`, Undo) · **Controls** (таблица: каждый контрол строкой — React DOM, React Native и сам дизайн: разметка
страницы «Ref - Components», нарисованная теми же CSS-переменными темы; одинаковые пропсы и начальное состояние из
`apps/demo/src/parity`; любое различие — баг. Снимок дизайна обновляется `node apps/demo/scripts/design-specimens.mjs
"<путь>/Ref - Components.dc.html"`) · **Icons**.

### React Native

```tsx
import { getTheme, BarWidget, resolveAndFit } from '@lazarus-ui/native'
import { GridView, usePager, PageDots, EdgeCue } from '@lazarus-ui/native/grid'   // жестовая сетка — отдельный вход

const t = getTheme('palenight', 'dark')

<BarWidget t={t} box={{ width: 164, height: 74 }} label="CPU temp" value={62} unit="°C" warn={75} crit={85} />
```

Peer-зависимости: `react`, `react-native`, `react-native-svg`, `expo-linear-gradient`. Сетка
(`@lazarus-ui/native/grid`) дополнительно требует `react-native-gesture-handler` и `react-native-reanimated`
(+ `react-native-worklets`, плагин в babel — последним); приложение, которое только рисует тайлы, их не тянет.
Шрифты Onest / Geist Mono грузите через `@expo-google-fonts/*` (`useFonts`) — тайлы ссылаются на имена вида
`GeistMono_700Bold`, `Onest_600SemiBold`.

На вебе (react-native-web) вызовите один раз `injectWebStyles(theme)` — он добавит keyframes (эквалайзер, волна
прогресса, бегущая строка, пульс алерта) и алиасы шрифтов.

**Vite + react-native-web.** Для DOM-приложения, которое рисует нативные тайлы через Vite, в
`packages/native/vite/` лежат стабы (`react-native` → RNW, `react-native-svg`, `expo-linear-gradient`,
`expo-blur`, assets-registry, codegen). Пример алиасов — в `server/src/renderer/vite.config.ts` Lazarus.

### React DOM

```tsx
import { createTheme, LazarusProvider } from '@lazarus-ui/web'
import { Button } from '@lazarus-ui/web/buttons' // любой компонент — отдельным модулем

const theme = createTheme({ palette: 'palenight', scheme: 'dark' }) // или { seed: { h: 150, c: 0.14 } }

export function App() {
  return (
    <LazarusProvider theme={theme} scale={1} fontScale={1} radiusScale={1}>
      <Button icon="check" width="100%" color="tertiary">
        Save
      </Button>
    </LazarusProvider>
  )
}
```

Всё настраивается на четырёх уровнях — подробно в [docs/customization.md](docs/customization.md):

- **Тема** — `createTheme` (встроенная палитра, свой oklch-seed, точечные токены), `ThemeScope` на поддерево.
- **Глобальные ручки** — `--lz-scale`, `--lz-font-scale`, `--lz-radius-scale`, `--font-ui`, `--font-mono`.
- **Токены компонента** — `--lz-button-height`, `--lz-field-radius`, … (списки — на страницах компонентов).
- **Пропсы** — у каждого DOM-компонента `className`, `style`, `ref`, нативные атрибуты, layout-пропсы (`width`,
  `height`, `min/max*`, `flex`, `grow`, `shrink`, `basis`, `alignSelf`, `margin`; число = px или любая CSS-строка),
  цветовые пропсы (роль темы или любой CSS-цвет), тексты/i18n через `labels`, controlled и uncontrolled режимы.
- **Раскладка** — `View`, `Stack`, `Row`, `Grid`, `Text`, `Divider` вместо собственного CSS.

Подпути: `@lazarus-ui/web/<module>` (`buttons`, `select`, `textfield`, `slider`, …), `/system`, `/theme`, `/icon`,
`/chrome`, `/grid`; `@lazarus-ui/core/<module>`. `sideEffects: false`.
Peer-зависимости: `react`, `react-dom`, `styled-components@6`.

---

## Тема (`core`)

- **23 палитры** (`PALETTE_LIST`, `PALETTE_ORDER`) — каждая задана 4 числами oklch (`SEEDS`); `genTokens` считает
  ~23 токена на схему (`dark` / `light`) и отдаёт **готовый sRGB** — нативный RN не понимает `oklch()`.
- `getTheme(palette, scheme) → Theme`: токены `bg s1 s2 s3 on onVar outline track primary onPrimary pc onPc tertiary
  tc onTc ok okC warn warnC crit critC onStatus scrim` + тени `shadowCard / shadowButton`.
  Устаревшие алиасы (`card`, `sheet`, `blue`, `cyan`, `orange`, …) оставлены для совместимости — помечены `@deprecated`.
- `createTheme({ palette?, seed?, scheme?, tokens?, shadowColor? })` — своя тема: встроенная палитра, свой oklch-seed
  (`{ h, c, h2?, c2? }`) и/или точные переопределения токенов.
- `themeCssVars(t)` — тема как `--bg`, `--primary`, … для DOM. `OLED_THEME` — чисто чёрная тема.
- `level(v, warn, crit)` → 0/1/2; пороги по убыванию (`warn > crit`) = обратная шкала (ниже — хуже, напр. ресурс SSD).
  `zone` / `zoneFill` — цвет статуса / заливки.
- `FONT`, `TYPE`, `RADII`, `SPACING`, `GRID`, `cellSize(w, h, cols, rows)`.

## Тайлы (`native`)

Каждый тайл — `({ t, box, ...props })`, где `box = { width, height }` в px. Тайлы презентационные: данные и колбэки
приходят пропсами, никакой логики источника данных.

| Тайл                | Что                                               | Ключевые пропсы                                                                                               |
| ------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `ValueWidget`       | число + единица; 2×2 — спарклайн и вторая строка  | `label value unit warn crit digits history sub accent`                                                        |
| `BarWidget`         | полоса (h1) / высокая полоса (h≥2), метка 90%     | `label value max unit warn crit mark`                                                                         |
| `VerticalBarWidget` | вертикальная колонка                              | как Bar                                                                                                       |
| `GraphWidget`       | линия, оси min/max, avg/max, линия бюджета        | `label value history unit digits budgetVal subLabels`                                                         |
| `SpeedometerWidget` | дуга r42                                          | `label value max unit warn crit`                                                                              |
| `LaunchWidget`      | ярлык действия: 1×1 / N×1 / 2×2, состояния        | `action: LaunchSpec, displayName, w h, state: 'pressed'                                                       | 'unset' | 'failed'` |
| `ButtonTile`        | кнопка (1×1) / строка с чипом (2×1+) / текст      | `data: ButtonTileData` (`icon primary secondary tone badge dim highlight pager imagePad`), `image`, `onPress` |
| `ClockWidget`       | время по размеру футпринта                        | `time ampm date`                                                                                              |
| `NowPlayingWidget`  | трек: compact / default / full, волна или линия   | `track artist album art pos len playing shuffle repeat liked progress on*`                                    |
| `LyricsWidget`      | синхронный текст                                  | `track artist lines idx pos`                                                                                  |
| `Feed`              | лента уведомлений, «N new», состояние авторизации | `items unread needsAuth title authTitle onPress`                                                              |
| `VoiceGrid`         | ростер голосового канала, лист-микшер по тапу     | `channel users joinTarget onJoin onUserVolume`                                                                |
| `VoiceMixer`        | фейдеры по участникам                             | `channel users onUserVolume`                                                                                  |
| `MicVolume`         | свой микрофон / выход, гориз./верт.               | `volume muted channel onVolume`                                                                               |
| `OffVeil`           | вуаль «отключено» над любым тайлом                | `label children`                                                                                              |

Поверхность: `Tile` (`tint`, `onPress`; алерт-пульс при `tint === t.critC`), `TileStateContext` (`hover` → `--s2`),
`useTileSurface`. Тайловые примитивы: `Fader` (фейдер внутри тайла), `Avatar`, `Icon`. Контролы — см. ниже.

## Хром тайла — «Tile states»

15 состояний канона: rest, hover, pressed, focus, alert, disabled, edit (покачивание ±0.6° / .32s + ✕), hover ✕,
selected (кольцо 3px, чип размера, пады на всех краях), pad → стрелки, resizing ok / нельзя, dragging ok / занято,
removed + Undo (5 с, `UNDO_MS`).

Детали есть в обоих рендерерах с одинаковыми именами: `SelectedRing FocusRing EditOutline PressVeil RemoveBadge
SizeChip ResizePad ResizeArrow DropGhost UndoBar` (+ `liftStyle` в native, `GhostChip` в web). Геометрия общая —
`padPos(edge, W, H)`, `arrowPos(edge, grow, W, H)`, `ARROW_ICON`, `sizeLabel` из `core`.

## Сетка

Модель: элементы — `{ key, x, y, w, h }` в **абсолютных** ячейках; страница = `rows` строк, страница элемента =
`floor(y / rows)`.

### Движок (`core`)

|                                                               |                                                                                                                                                                               |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `snapMove(cur, px, py, step, pageBase, cols, rows)`           | куда падает свободно перетащенный тайл                                                                                                                                        |
| `snapResize(cur, rawW, rawH, edge, allowed, cols, rows)`      | ближайший разрешённый размер, противоположный край на месте                                                                                                                   |
| `resizeStep(cur, edge, ±1, allowed, others, cols, rows)`      | шаг стрелки: бокс или `null` (размер не разрешён / вне страницы / сосед)                                                                                                      |
| `resolveCollisions` / `resolveAndFit`                         | своп с единственным соседом или минимальный сдвиг задетых; не выталкивает на следующую страницу, пока на текущей есть место                                                   |
| `previewMove(items, key, to, cols, rows)`                     | живой рефлоу: раскладка, которую оставит дроп, + `valid` (тайл остался на своей странице). Оба грида показывают её во время ховера (соседи плывут на spring) и коммитят её же |
| `findSlot`, `nearestFreeSlot`, `compact`, `refitLayout`       | первое свободное место, ближайшее, «гравитация», перекладка под новую форму сетки                                                                                             |
| `pagesUsed`, `contentPages`, `pageOf`, `nextFlipPage`         | страницы                                                                                                                                                                      |
| `fitCount`, `spanPx`, `maxCellFor`, `gridDims`, `rotateFrame` | геометрия клеток под экран, поворот                                                                                                                                           |
| `EDGE_DWELL_MS`                                               | сколько держать тайл у края до перелистывания                                                                                                                                 |

### `GridView` (React Native) — `@lazarus-ui/native/grid`

```tsx
const pager = usePager({ items, rows, landscape, editing })   // stride?: шаг ленты страниц (по умолчанию — экран)

<EdgeCue t={t} pager={pager} />            {/* свечение у края во время удержания */}
<GridView
  t={t} items={items} pager={pager} cols={4} rows={8} cell={64}
  editing={editing} selectedKey={sel} onSelect={setSel}
  allowedSizes={(it) => SIZES[it.kind]}
  onCommit={(key, box) => setItems((p) => /* resolveAndFit(...) или отправка на сервер */)}
  onRemove={remove} onActivate={(it, hold) => fire(it, hold)}
  onFeedback={(kind) => haptics(kind)} onLongPressEmpty={() => setEditing(true)}
  renderTile={(it, size) => <MyTile item={it} {...size} />}
  busy={pending}                           {/* правка в полёте: тайл приглушён со спиннером, сетка заблокирована */}
/>
<PageDots t={t} totalPages={pager.totalPages} page={pager.page} goToPage={pager.goToPage} />
```

Режим просмотра: свайп по страницам, тап / удержание тайла. Edit: покачивание, ✕, долгий тап — перенос (тайл
поднимается над зелёным гостом, у края экрана — перелистывание), тап — выделение, тап по паду — стрелки, тап по
стрелке — шаг на клетку. `usePager` — headless: точки и подсветку края можно ставить где угодно.

### `GridCanvas` (React DOM)

```tsx
;<GridCanvas
  items={items}
  onChange={setItems}
  cell={64}
  cols={4}
  rows={8}
  page={page}
  onPageChange={setPage}
  maxPage={contentPages(items, 8)}
  allowedSizes={(it) => SIZES[it.kind]}
  selectedKey={sel}
  onSelect={setSel}
  onRemove={remove}
  onActivate={fire}
  flipZone={() => frameRef.current}
  pendingItem={dragging}
  onDropExternal={(x, y) => add(x, y)} // перетаскивание извне (HTML5 DnD)
  renderTile={(it, s) => <MyTile item={it} hover={s.hover} width={s.width} height={s.height} />}
/>
```

Всегда редактируемая: клик — выделение (пады → наведение показывает стрелки, клик — шаг), удержание 500 мс или
сдвиг 5px — перенос (тайл в портале в `<body>`, не обрезается и переживает смену страницы; гост зелёный / красный
«No room»), удержание за краем `flipZone` — перелистывание, Ctrl/⌘-клик — активация. Канвас можно масштабировать
CSS-ом — дельты курсора делятся на экранный масштаб. Нативные тайлы внутри: оберните в
`<TileStateContext.Provider value={{ hover: s.hover }}>`.

## Контролы (`web` и `native`)

Один набор в двух рендерерах: одинаковые имена и пропсы (RN-версия дополнительно принимает необязательный `t` —
иначе берёт тему из ближайшего `ThemeProvider`). Платформенные отличия: `FieldText` на RN — `onChangeText` вместо
DOM-события; перетаскивание файлов (`PathField`/`DropArea`) только в DOM — на RN состояние задаётся пропсами
`dragOver`/`state`, выбор — через `onBrowse`/`onClick`; `ShortcutRecorder` слушает клавиатуру в DOM и на
react-native-web; `Tooltip` — наведение на вебе, долгий тап на телефоне; `Dialog` без `inline` на RN — `Modal`.

Кнопки (`Button` filled/tonal/outlined/text/danger × размеры, `IconButton`, `Fab`), `Segmented`, `ConnectedGroup`,
`Tabs`, `ScrollableTabs`, `FloatingTabBar`, `Chip`, `RadioGroup`, `Breadcrumbs`, `TextField`, `TextArea`,
`SecretField`, `SearchBar`, `Stepper`, `Select` (группы, поиск, browse), `MultiSelect`, `IconGrid`, `Check`, `Toggle`,
`Slider`, `VolumeFader`, `TreeSelect`, `PathField`, `DropArea`, `ShortcutRecorder`, `CsvRecorder`, `Badge`,
`StatusDot`, `Toast`, `Tooltip`, `Progress`, `WaveProgress`, `Loader`, `Skeleton`, `ListRow`, `Menu`, `Dialog`,
`EmptyState`, `Note`, `FieldLabel`, `FieldText`, `Icon` (+ голый `Switch` на RN). Все состояния обоих рендереров
бок о бок — на странице Controls демо.

## Иконки

235 иконок (Material Design Icons + бренды simple-icons) — инлайн-пути 24×24 в `core` (`ICON_PATHS`), без
иконочного шрифта. `Icon` есть в обоих рендерерах. Добавить: дописать маппинг в
`packages/core/src/icons/generate.mjs` и `npm run icons`.

---

## Разработка

```bash
npm test                # vitest: core (node) + DOM-контролы web + native-тайлы через react-native-web (happy-dom + Testing Library)
npm run test:coverage   # core держит 100% (решения, которым верят оба рендерера); проверенные контролы web — от 80%
npm run typecheck       # все пакеты + демо
npm run lint            # biome
npm run docs            # сайт документации (Vite, http://localhost:8791)
```

- Пакеты потребляются **исходниками TS** (`main: src/index.ts`) — Metro/Vite компилируют их сами, шага сборки нет.
- Один React на всё дерево: `react`/`react-dom` закреплены в корне на версии, которую требует Expo SDK 58 (19.3.0).
- Всё, что принимает решение (куда падает тайл, можно ли шагнуть, перелистнуть ли страницу) — в `core` с тестами;
  рендереры только рисуют и ловят указатель.
- Новая возможность → в оба рендерера и на страницу демо (RN и DOM рядом).
- Файлы — UTF-8. Не правьте их через PowerShell `Get-Content`/`Set-Content` (кодовая страница по умолчанию даёт
  mojibake).

### Подключение в приложение

Lazarus подключает репозиторий git-сабмодулем и добавляет `lazarus-ui/packages/*` в свои npm workspaces —
пакеты резолвятся как воркспейсы, одна копия React. Обновить: `git submodule update --remote lazarus-ui`.
