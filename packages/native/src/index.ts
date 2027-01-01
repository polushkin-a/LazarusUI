// @unspoken/vessel-ui-native — React Native (and react-native-web) renderer: the theme provider, icons, the tile surface and
// chrome, and the controls (twins of @unspoken/vessel-ui: same names, same props, an optional `t` theme on each). Re-exports
// @unspoken/vessel-ui-core, so an app imports everything from one place. The gesture grid (GridView, usePager, …) is a separate
// entry: `@unspoken/vessel-ui-native/grid`.
// Every name is listed: what isn't here can change without notice (packages/web/src/api.test.ts keeps it so).

export * from '@unspoken/vessel-ui-core'

// the app: theme, texts, icons
export { boxStyle, type HandleProps, type LayoutProps, type StyleProps } from './system'
export type { FieldSize, InputAccess, InputProps } from './controls/fieldbox'
export { ConfigProvider } from '@unspoken/vessel-ui-core/react'
export { VesselProvider, useVesselTheme, type VesselProviderProps } from './theme/VesselProvider'
export { Icon, type IconSource, type IconProps } from './icons/Icon'
export { injectWebStyles } from './webStyles'
export { useT } from './controls/base'
export { useReducedMotion } from './controls/motion'

// controls
export { Button, IconButton, Fab, type BtnVariant, type BtnSize } from './controls/buttons'
export { Segmented, Tabs, type SegOption, type TabOption } from './controls/nav'
export { Chip } from './controls/chip'
export { RadioGroup, type RadioOption } from './controls/radio'
export { Breadcrumbs } from './controls/breadcrumbs'
export { ConnectedGroup, ScrollableTabs, type GroupOption, type CatOption } from './controls/groups'
export { TextField, TextArea } from './controls/inputs'
export { SecretField } from './controls/secret'
export { SearchBar } from './controls/search'
export { Stepper } from './controls/stepper'
export { FieldLabel, FieldText, Note, type NoteTone } from './controls/fields'
export { Switch, Toggle } from './controls/switch'
export { Check, MultiSelect, type MultiOption } from './controls/check'
export { IconGrid, type IconGridOption } from './controls/icongrid'
export { Select } from './controls/select'
export type { SelectOption } from './controls/options'
export { HueSlider } from './controls/hueSlider'
export { Slider } from './controls/slider'
export { Fader } from './controls/fader'
export { TreeSelect, type TreeRow, type TreeSection } from './controls/tree'
export { PathField, DropArea, type DropState } from './controls/files'
export { ShortcutRecorder } from './controls/shortcut'
export { Badge, StatusDot, Progress, Skeleton, WaveProgress } from './controls/feedback'
export { Loader } from './controls/loader'
export type { Tone } from './controls/tones'
export { Toast, type ToastTone } from './controls/toast'
export { Tooltip } from './controls/tooltip'
export { Dialog } from './controls/dialog'
export { ListRow, EmptyState } from './controls/surfaces'
export { Menu, type MenuProps } from './controls/menu'
export type {
  MenuAction,
  MenuCheck,
  MenuDivider,
  MenuEntry,
  MenuHeading,
  MenuItem,
  MenuSubmenu,
} from './controls/menuitems'
export { ContextMenu } from './controls/contextmenu'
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
export { RangeCalendar, type RangeOptions } from './controls/rangecalendar'
export { DatePicker } from './controls/datepicker'
export { DateRangePicker } from './controls/daterangepicker'
export { TimePicker } from './controls/timepicker'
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
  SelectedRing,
  FocusRing,
} from './components/TileChrome'
export { UndoBar } from './components/UndoBar'
