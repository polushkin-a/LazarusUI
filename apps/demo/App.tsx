import { useEffect, useState } from 'react'
import { Pressable, ScrollView, Text, useColorScheme, useWindowDimensions, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { StatusBar } from 'expo-status-bar'
import { useFonts } from 'expo-font'
import { GeistMono_400Regular, GeistMono_700Bold, GeistMono_800ExtraBold } from '@expo-google-fonts/geist-mono'
import { Onest_400Regular, Onest_600SemiBold, Onest_700Bold, Onest_800ExtraBold } from '@expo-google-fonts/onest'
import { DEFAULT_PALETTE, FONT, getTheme, Icon, injectWebStyles, type Palette, type Scheme } from '@lazarus-ui/native'
import { GallerySection } from './src/gallery/Gallery'
import { TilesSection } from './src/sections/Tiles'
import { Baseline } from './src/baseline/Baseline'
import { ControlsSection, GridSection, IconsSection, Overview, StatesSection, ThemeSection } from './src/sections'

const PAGES = [
  { id: 'overview', label: 'Overview', icon: 'home' },
  { id: 'theme', label: 'Theme', icon: 'tune' },
  { id: 'tiles', label: 'Tiles', icon: 'widgets' },
  { id: 'gallery', label: 'Gallery', icon: 'apps' },
  { id: 'states', label: 'Tile states', icon: 'crop_square' },
  { id: 'grid', label: 'Grid & DnD', icon: 'grid_view' },
  { id: 'controls', label: 'Controls', icon: 'settings' },
  { id: 'icons', label: 'Icons', icon: 'star' },
] as const
type PageId = (typeof PAGES)[number]['id']
/** `?page=<id>` (web) opens that page. */
const pageFromUrl = (): PageId => {
  const q = typeof window !== 'undefined' && window.location ? new URLSearchParams(window.location.search) : null
  const p = PAGES.find((x) => x.id === q?.get('page'))
  return p?.id ?? 'overview'
}

export default function App() {
  const system = useColorScheme()
  const [scheme, setScheme] = useState<Scheme>(system === 'light' ? 'light' : 'dark')
  const [palette, setPalette] = useState<Palette>(DEFAULT_PALETTE)
  const [page, setPage] = useState<PageId>(pageFromUrl)
  const { width } = useWindowDimensions()
  const t = getTheme(palette, scheme)
  const wide = width >= 900
  const [fontsLoaded] = useFonts({
    GeistMono_400Regular,
    GeistMono_700Bold,
    GeistMono_800ExtraBold,
    Onest_400Regular,
    Onest_600SemiBold,
    Onest_700Bold,
    Onest_800ExtraBold,
  })

  // Web: keyframes + font aliases + the theme as CSS vars on <html> (no-op on iOS/Android).
  useEffect(() => injectWebStyles(t, { fonts: false }), [t])

  if (!fontsLoaded) return null

  // `?baseline[=prefix]` (web): the visual-regression fixtures alone.
  const q = typeof window !== 'undefined' && window.location ? new URLSearchParams(window.location.search) : null
  if (q?.has('baseline'))
    return (
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: t.bg }}>
        <ScrollView>
          <Baseline t={t} only={q.get('baseline') || undefined} />
        </ScrollView>
      </GestureHandlerRootView>
    )

  const nav = (
    <View style={{ gap: 4, ...(wide ? { width: 220 } : { flexDirection: 'row', flexWrap: 'wrap' }) }}>
      {PAGES.map((p) => {
        const on = p.id === page
        return (
          <Pressable
            key={p.id}
            onPress={() => setPage(p.id)}
            style={{
              height: 44,
              paddingHorizontal: 14,
              borderRadius: 22,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              backgroundColor: on ? t.pc : 'transparent',
            }}
          >
            <Icon name={p.icon} size={20} color={on ? t.onPc : t.onVar} />
            <Text style={{ fontFamily: FONT.uiBold, fontSize: 14.5, color: on ? t.onPc : t.on }}>{p.label}</Text>
          </Pressable>
        )
      })}
    </View>
  )

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: t.bg }}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column' }}>
        <View
          style={{
            padding: 20,
            gap: 20,
            backgroundColor: t.s1,
            ...(wide ? { borderRightWidth: 1, borderRightColor: t.outline } : null),
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 12,
                backgroundColor: t.primary,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name="bolt" size={20} color={t.onPrimary} />
            </View>
            <Text style={{ fontFamily: FONT.uiBold, fontSize: 18, fontWeight: '800', color: t.on }}>Lazarus UI</Text>
          </View>
          {nav}
          <Pressable
            onPress={() => setScheme(scheme === 'dark' ? 'light' : 'dark')}
            style={{
              height: 40,
              borderRadius: 20,
              paddingHorizontal: 14,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              backgroundColor: t.s2,
            }}
          >
            <Icon name={scheme === 'dark' ? 'light_mode' : 'dark_mode'} size={18} color={t.on} />
            <Text style={{ fontFamily: FONT.uiMed, fontSize: 13.5, color: t.on }}>
              {scheme === 'dark' ? 'Light' : 'Dark'} scheme
            </Text>
          </Pressable>
        </View>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: wide ? 40 : 18, paddingBottom: 120 }}>
          {page === 'overview' ? <Overview t={t} /> : null}
          {page === 'theme' ? <ThemeSection t={t} palette={palette} scheme={scheme} onPalette={setPalette} /> : null}
          {page === 'tiles' ? <TilesSection t={t} /> : null}
          {page === 'gallery' ? <GallerySection t={t} /> : null}
          {page === 'states' ? <StatesSection t={t} /> : null}
          {page === 'grid' ? <GridSection t={t} /> : null}
          {page === 'controls' ? <ControlsSection t={t} palette={palette} scheme={scheme} /> : null}
          {page === 'icons' ? <IconsSection t={t} /> : null}
        </ScrollView>
      </View>
    </GestureHandlerRootView>
  )
}
