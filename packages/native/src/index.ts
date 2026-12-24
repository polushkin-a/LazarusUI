// @vessel-ui/native — React Native (and react-native-web) renderer: the theme provider, icons, the tile surface and
// chrome, and the controls (twins of @vessel-ui/web: same names, same props, an optional `t` theme on each). Re-exports
// @vessel-ui/core, so an app imports everything from one place. The gesture grid (GridView, usePager, …) is a separate
// entry: `@vessel-ui/native/grid`.
// Every name is listed: what isn't here can change without notice (packages/web/src/api.test.ts keeps it so).

export * from '@vessel-ui/core'

// the app: theme, texts, icons
export { boxStyle, type HandleProps, type LayoutProps, type StyleProps } from './system'
export type { InputAccess, InputProps } from './controls/fieldbox'
export { ConfigProvider } from '@vessel-ui/core/react'
export { VesselProvider, useVesselTheme, type VesselProviderProps } from './theme/VesselProvider'
export { Icon, type IconSource, type IconProps } from './icons/Icon'
export { injectWebStyles } from './webStyles'
export { useT } from './controls/base'

// controls
export { Button, IconButton, Fab, type BtnVariant, type BtnSize } from './controls/buttons'
export { Segmented, Tabs, Chip, RadioGroup, type SegOption, type TabOption, type RadioOption } from './controls/nav'
export { ConnectedGroup, ScrollableTabs, Breadcrumbs, type GroupOption, type CatOption } from './controls/groups'
export { TextField, TextArea, SecretField, SearchBar } from './controls/inputs'
export { Stepper } from './controls/stepper'
export {
  FieldLabel,
  FieldText,
  Switch,
  Toggle,
  Check,
  MultiSelect,
  Note,
  IconGrid,
  type MultiOption,
  type NoteTone,
} from './controls/fields'
export { Select } from './controls/select'
export type { SelectOption } from './controls/options'
export { HueSlider } from './controls/hueSlider'
export { Slider, VolumeFader } from './controls/slider'
export { TreeSelect, type TreeRow, type TreeSection } from './controls/tree'
export { PathField, DropArea, type DropState } from './controls/files'
export { ShortcutRecorder } from './controls/shortcut'
export { Badge, StatusDot, Progress, Skeleton, WaveProgress, Loader } from './controls/feedback'
export type { Tone } from './controls/tones'
export { Toast, type ToastTone } from './controls/toast'
export { Tooltip } from './controls/tooltip'
export { ListRow, Menu, Dialog, EmptyState, type MenuEntry } from './controls/surfaces'
export { Card, type CardVariant } from './controls/card'
export { Accordion, type AccordionItem } from './controls/accordion'
export { Alert, type AlertTone } from './controls/alert'
export { Avatar, AvatarGroup, type AvatarSize, type AvatarShape, type AvatarStatus } from './controls/avatar'
export { Link } from './controls/link'
export { Popover, MenuButton } from './controls/popover'
export { Drawer } from './controls/drawer'
export { ToastRegion, type ToastPlacement } from './controls/toastregion'
export { NumberField } from './controls/numberfield'
export { Combobox } from './controls/combobox'
export { RangeSlider } from './controls/rangeslider'
export { Calendar, type CalendarOptions } from './controls/calendar'
export { DatePicker } from './controls/datepicker'
export { PageStrip } from './controls/pages'
export { FloatingTabBar } from './controls/floatbar'
export { Pagination } from './controls/pagination'
export { Table } from './controls/table'
export type { TableColumn } from './controls/tableColumn'

// the tile surface, and the chrome around it
export { useTileSurface, Tile, type TileProps, TileStateContext } from './components/Tile'
export {
  EditOutline,
  PressVeil,
  RemoveBadge,
  LockBadge,
  RotateBadge,
  SizeChip,
  ResizePad,
  ResizeArrow,
  DropGhost,
  liftStyle,
  UndoBar,
  SelectedRing,
  FocusRing,
} from './components/TileChrome'
