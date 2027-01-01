// @unspoken/vessel-ui — React DOM renderer: controls, the DOM tile chrome and the mouse-driven GridCanvas, styled by
// one static CSS file per component (BEM classes inside `@layer vessel`; see docs/STYLING.md). Re-exports
// @unspoken/vessel-ui-core, so an app imports everything from one place. Colours come from the theme's CSS vars — call
// `useThemeVars(theme)` (or wrap in `<ThemeScope>`) and render `<VesselGlobalStyle fonts />` to load the fonts from
// Google Fonts. Importing it does nothing by itself, so a bundler drops what an app doesn't use; icons by name are
// registered by the app (see Icon.tsx).
// Every name is listed: what isn't here can change without notice (packages/web/src/api.test.ts keeps it so).

export * from '@unspoken/vessel-ui-core'

// the app: theme, texts, icons
export { ConfigProvider } from '@unspoken/vessel-ui-core/react'
export type { Size, LayoutProps, StyleProps } from './system'
export {
  VesselGlobalStyle,
  useThemeVars,
  ThemeScope,
  VesselProvider,
  type DesignKnobs,
  type ThemeScopeProps,
  type VesselProviderProps,
} from './theme'
export { Icon, type IconSource, type IconProps } from './Icon'

// controls
export {
  View,
  Stack,
  Row,
  Grid,
  Text,
  Divider,
  type Surface,
  type ViewProps,
  type StackProps,
  type GridProps,
  type TextVariant,
  type TextColor,
  type TextProps,
} from './components/layout'
export { Accordion, type AccordionItem, type AccordionProps } from './components/accordion'
export { Alert, type AlertTone, type AlertProps } from './components/alert'
export {
  Avatar,
  AvatarGroup,
  type AvatarSize,
  type AvatarShape,
  type AvatarStatus,
  type AvatarProps,
  type AvatarGroupProps,
} from './components/avatar'
export { Badge, StatusDot, type Tone, type BadgeProps, type StatusDotProps } from './components/badge'
export { Breadcrumbs, type BreadcrumbsProps } from './components/breadcrumbs'
export {
  Button,
  IconButton,
  Fab,
  type BtnVariant,
  type BtnSize,
  type ButtonColor,
  type ButtonProps,
  type IconButtonProps,
  type FabProps,
} from './components/buttons'
export { Calendar, type CalendarProps } from './components/calendar'
export { Card, type CardVariant, type HeadingLevel, type CardProps } from './components/card'
export { Check, type CheckProps } from './components/check'
export { Chip, type ChipProps } from './components/chip'
export { Combobox, type ComboboxProps } from './components/combobox'
export { ConnectedGroup, type GroupOption, type ConnectedGroupProps } from './components/connectedgroup'
export { DatePicker, type DatePickerProps } from './components/datepicker'
export { DateRangePicker, type DateRangePickerProps } from './components/daterangepicker'
export { Dialog, type DialogProps } from './components/dialog'
export { Drawer, type DrawerProps } from './components/drawer'
export { EmptyState, type EmptyStateProps } from './components/emptystate'
export { Fader, type FaderProps } from './components/fader'
export {
  FieldFrame,
  type FieldSize,
  type FieldFrameProps,
  type FieldControl,
  useFieldControl,
} from './components/field'
export { FieldLabel, FieldText, type FieldLabelProps } from './components/fieldlabel'
export { PathField, DropArea, type PathFieldProps, type DropState, type DropAreaProps } from './components/files'
export { FloatingTabBar, type FloatingTabBarProps } from './components/floatbar'
export { IconGrid, type IconGridImage, type IconGridOption, type IconGridProps } from './components/icongrid'
export { Link, type LinkProps } from './components/link'
export { ListRow, type ListRowProps } from './components/listrow'
export { ContextMenu, type ContextMenuProps } from './components/contextmenu'
export { Menu, type MenuProps } from './components/menu'
export type {
  MenuAction,
  MenuCheck,
  MenuDivider,
  MenuEntry,
  MenuHeading,
  MenuItem,
  MenuSubmenu,
} from './components/menuitems'
export { MenuButton, type MenuButtonProps } from './components/menubutton'
export { MultiSelect, type MultiOption, type MultiSelectProps } from './components/multiselect'
export { Note, type NoteTone, type NoteProps } from './components/note'
export { NumberField, type NumberFieldProps } from './components/numberfield'
export { PageDots, type PageDotsProps } from './components/pagedots'
export { PageStrip, type PageStripProps } from './components/pages'
export { Pagination, type PaginationProps } from './components/pagination'
export { Popover, type PopoverProps } from './components/popover'
export {
  Progress,
  Skeleton,
  WaveProgress,
  Loader,
  type ProgressProps,
  type SkeletonProps,
  type WaveProgressProps,
  type LoaderProps,
} from './components/progress'
export { RadioGroup, type RadioOption, type RadioGroupProps } from './components/radio'
export { RangeCalendar, type RangeCalendarProps } from './components/rangecalendar'
export { RangeSlider, type RangeSliderProps } from './components/rangeslider'
export { ScrollableTabs, type CatOption, type ScrollableTabsProps } from './components/scrolltabs'
export { SearchBar, type SearchBarProps } from './components/search'
export { SecretField, type SecretFieldProps } from './components/secret'
export { Segmented, type SegOption, type SegmentedProps } from './components/segmented'
export { Select, type SelectProps } from './components/select'
export type { SelectOption } from './components/options'
export { ShortcutRecorder, type ShortcutRecorderProps } from './components/shortcut'
export { Slider, HueSlider, type SliderProps, type HueSliderProps } from './components/slider'
export { Stepper, type StepperProps } from './components/stepper'
export { Table, type TableColumn, type TableProps } from './components/table'
export { Tabs, TabPanel, type TabOption, type TabsProps, type TabPanelProps } from './components/tabs'
export { TextField, TextArea, type TextFieldProps, type TextAreaProps } from './components/textfield'
export { TimePicker, type TimePickerProps } from './components/timepicker'
export { Toast, type ToastTone, type ToastProps } from './components/toast'
export { ToastRegion, type ToastPlacement, type ToastRegionProps } from './components/toastregion'
export { Toggle, type ToggleProps } from './components/toggle'
export { Tooltip, type TooltipProps } from './components/tooltip'
export { TreeSelect, type TreeRow, type TreeSection, type TreeSelectProps } from './components/tree'

// the grid, and the chrome around a tile
export type { GridItem, TileRenderState } from './grid/types'
export { GridCanvas, type GridCanvasProps } from './grid/GridCanvas'
export {
  RemoveBadge,
  LockBadge,
  RotateBadge,
  SizeChip,
  ResizePad,
  ResizeArrow,
  ResizeArrowPair,
  DropGhost,
  GhostChip,
  UndoBar,
  SelectedRing,
  HoverRing,
  FocusRing,
  EditOutline,
  PressVeil,
} from './chrome'
