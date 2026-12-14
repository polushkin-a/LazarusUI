import { View, Text, ScrollView, Pressable } from 'react-native'
import { Icon } from '@lazarus-ui/native'
import { FONT, type Theme } from '@lazarus-ui/native'
import type { WidgetBox } from './helpers'
import { Avatar, isDarkBg, surfaceTokens } from './voiceGridParts'
import { useTileSurface } from '@lazarus-ui/native'

export interface FeedItem {
  title?: string
  /** The author alone, when known — drawn bold, with the rest of the title quiet ("Kira in #clips"). */
  name?: string | null
  body?: string
  /** Avatar image URI; initials are drawn without one. */
  icon?: string | null
  /** Epoch ms — shown as a short age ("5m"). */
  at?: number
}

export interface FeedProps {
  t: Theme
  box: WidgetBox
  /** Newest first. */
  items?: FeedItem[]
  /** Items since the tile was last tapped — the header's "N new" pill. */
  unread?: number
  /** The feed's source isn't authorized yet: show the tap-to-authorize state instead of items. */
  needsAuth?: boolean
  title?: string
  authTitle?: string
  /** Tap: authorize when `needsAuth`, else e.g. mark the feed read. */
  onPress?: () => void
}

/** Short relative age: "now", "5m", "2h", "3d". */
function ago(at?: number): string {
  if (!at) return ''
  const sec = Math.max(0, Math.round((Date.now() - at) / 1000))
  if (sec < 60) return 'now'
  if (sec < 3600) return `${Math.floor(sec / 60)}m`
  if (sec < 86400) return `${Math.floor(sec / 3600)}h`
  return `${Math.floor(sec / 86400)}d`
}

// Module-level (not inline in render) so re-rendering the feed doesn't remount rows and reload their avatars.
function Row({ t, ok, item }: { t: Theme; ok: string; item: FeedItem }) {
  const title = item.title || ''
  const name = item.name && title.startsWith(item.name) ? item.name : null
  const who = name ?? title
  return (
    <View style={{ height: 46, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 6 }}>
      <Avatar
        t={t}
        user={{ id: who, name: who, avatar: item.icon ?? undefined }}
        size={30}
        ok={ok}
        cardColor={t.s1}
        ring={{ color: 'transparent', width: 0 }}
      />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ fontFamily: FONT.uiBold, fontSize: 13, fontWeight: '700', color: t.on }}>
          {who}
          {name ? (
            <Text style={{ fontFamily: FONT.uiMed, fontWeight: '500', color: t.onVar }}>
              {title.slice(name.length)}
            </Text>
          ) : null}
        </Text>
        {item.body ? (
          <Text numberOfLines={1} style={{ fontFamily: FONT.ui, fontSize: 12, color: t.onVar }}>
            {item.body}
          </Text>
        ) : null}
      </View>
      <Text style={{ fontFamily: FONT.monoReg, fontSize: 11, color: t.onVar }}>{ago(item.at)}</Text>
    </View>
  )
}

/**
 * A read-only in-tile feed (canon isFeed) — notifications / messages, newest first, with an "N new" pill until
 * the tile is tapped. While the source isn't authorized (`needsAuth`) the tile is a tap-to-authorize state.
 */
export function Feed({
  t,
  box,
  items = [],
  unread: unreadIn = 0,
  needsAuth = false,
  title = 'Notifications',
  authTitle = 'Enable notifications',
  onPress,
}: FeedProps) {
  const s = surfaceTokens(t, isDarkBg(t.bg))
  const surface = useTileSurface(t)
  const unread = needsAuth ? 0 : unreadIn

  return (
    <View style={[box, { backgroundColor: surface, borderRadius: 24, padding: 10, gap: 2, overflow: 'hidden' }]}>
      <View
        style={{
          height: 34,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          paddingHorizontal: 12,
          borderRadius: 14,
          backgroundColor: t.s2,
        }}
      >
        <Icon name="notifications" size={17} color={t.onVar} />
        <Text style={{ fontFamily: FONT.uiBold, fontSize: 13.5, fontWeight: '700', color: t.on }}>{title}</Text>
        {unread > 0 ? (
          <View
            style={{
              marginLeft: 'auto',
              height: 20,
              paddingHorizontal: 8,
              borderRadius: 10,
              backgroundColor: t.primary,
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontFamily: FONT.uiBold, fontSize: 11.5, fontWeight: '700', color: t.onPrimary }}>
              {unread} new
            </Text>
          </View>
        ) : null}
      </View>
      {needsAuth ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          <Icon name="notifications_off" size={30} color={t.onVar} />
          <Text
            style={{ fontFamily: FONT.uiBold, fontSize: 14.5, fontWeight: '700', color: t.on, textAlign: 'center' }}
          >
            {authTitle}
          </Text>
          <Pressable
            onPress={onPress}
            accessibilityRole="button"
            style={{
              height: 40,
              paddingHorizontal: 16,
              borderRadius: 20,
              backgroundColor: t.primary,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Icon name="lock_open" size={17} color={t.onPrimary} />
            <Text style={{ fontFamily: FONT.uiBold, fontSize: 13.5, fontWeight: '700', color: t.onPrimary }}>
              Tap to authorize
            </Text>
          </Pressable>
        </View>
      ) : items.length === 0 ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: FONT.ui, fontSize: 12, color: t.onVar }}>No notifications yet</Text>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
          {items.map((item, i) => (
            <Row key={`${item.at}-${i}`} t={t} ok={s.ok} item={item} />
          ))}
        </ScrollView>
      )}
    </View>
  )
}
