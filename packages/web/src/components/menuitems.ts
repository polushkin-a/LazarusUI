// What stands in a Menu.
import type { ReactElement } from 'react'
import type { IconSource } from '../Icon'

interface MenuItemBase {
  /** Stable key (defaults to the position). */
  id?: string
  icon?: IconSource
  label: string
  disabled?: boolean
  divider?: never
  heading?: never
}
/** A thing to do. */
export interface MenuAction extends MenuItemBase {
  shortcut?: string
  danger?: boolean
  onClick?: () => void
  /** Makes the item your own link: a router's `<Link to="/x" />`, or an `<a href>`. */
  render?: ReactElement
  checked?: never
  items?: never
}
/** A thing that is on or off, with a tick while it is on. */
export interface MenuCheck extends MenuItemBase {
  checked: boolean
  /** Called with what it should be now; a `radio` that is on already stays on. */
  onChange?: (checked: boolean) => void
  /** One of several: give each of them `radio`, and a `heading` over them. */
  radio?: boolean
  /** Leaves the menu open when picked, for several to be set in one go. */
  keepOpen?: boolean
  shortcut?: string
  items?: never
}
/** An item that opens a menu of its own. */
export interface MenuSubmenu extends MenuItemBase {
  items: MenuEntry[]
  checked?: never
}
/** A line between two groups of items. */
export interface MenuDivider {
  divider: true
  id?: string
  heading?: never
}
/** Names the items under it, up to the next heading or divider. */
export interface MenuHeading {
  heading: string
  id?: string
  divider?: never
}
export type MenuItem = MenuAction | MenuCheck | MenuSubmenu
export type MenuEntry = MenuItem | MenuDivider | MenuHeading

export const isItem = (it: MenuEntry | undefined): it is MenuItem => !!it && !it.divider && it.heading === undefined
