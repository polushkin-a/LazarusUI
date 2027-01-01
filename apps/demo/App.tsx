import { useEffect, useState } from 'react'
import { Pressable, ScrollView, Text, useColorScheme, useWindowDimensions, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { useFonts } from 'expo-font'
import {
  GeistMono_400Regular,
  GeistMono_500Medium,
  GeistMono_600SemiBold,
  GeistMono_700Bold,
} from '@expo-google-fonts/geist-mono'
import {
  Onest_400Regular,
  Onest_500Medium,
  Onest_600SemiBold,
  Onest_700Bold,
  Onest_800ExtraBold,
} from '@expo-google-fonts/onest'
import {
  DEFAULT_PALETTE,
  FONT,
  getTheme,
  Icon,
  injectWebStyles,
  type Palette,
  type Scheme,
  VesselProvider,
} from '@unspoken/vessel-ui-native'
import { ControlsSection, GridSection, IconsSection, Overview, StatesSection, ThemeSection } from './src/sections'

const PAGES = [
  { id: 'overview', label: 'Overview', icon: 'home' },
  { id: 'theme', label: 'Theme', icon: 'tune' },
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
  return (
    <SafeAreaProvider>
      <Demo />
    </SafeAreaProvider>
  )
}

function Demo() {
  const insets = useSafeAreaInsets()
  const system = useColorScheme()
  const [scheme, setScheme] = useState<Scheme>(system === 'light' ? 'light' : 'dark')
  const [palette, setPalette] = useState<Palette>(DEFAULT_PALETTE)
  const [page, setPage] = useState<PageId>(pageFromUrl)
  const { width } = useWindowDimensions()
  const t = getTheme(palette, scheme)
  const wide = width >= 900
  const [fontsLoaded] = useFonts({
    GeistMono_400Regular,
    GeistMono_500Medium,
    GeistMono_600SemiBold,
    GeistMono_700Bold,
    Onest_400Regular,
    Onest_500Medium,
    Onest_600SemiBold,
    Onest_700Bold,
    Onest_800ExtraBold,
  })

  // Web: keyframes + font aliases + the theme as CSS vars on <html> (no-op on iOS/Android).
  useEffect(() => injectWebStyles(t, { fonts: false }), [t])

  if (!fontsLoaded) return null

  const nav = (
    <View style={{ gap: 4, ...(wide ? { width: 220 } : { flexDirection: 'row', flexWrap: 'wrap' }) }}>
      {PAGES.map((p) => {
        const on = p.id === page
        return (
          <Pressable
            key={p.id}
            role="button"
            aria-current={on ? 'page' : undefined}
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
    <VesselProvider theme={t} insets={insets}>
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: t.bg }}>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column' }}>
          <View
            role="navigation"
            style={{
              padding: 20,
              paddingTop: 20 + insets.top,
              paddingLeft: 20 + insets.left,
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
              <Text style={{ fontFamily: FONT.uiExtra, fontSize: 18, fontWeight: '800', color: t.on }}>VesselUI</Text>
            </View>
            {nav}
            <Pressable
              role="button"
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
              <Text style={{ fontFamily: FONT.uiSemi, fontSize: 13.5, color: t.on }}>
                {scheme === 'dark' ? 'Light' : 'Dark'} scheme
              </Text>
            </Pressable>
          </View>
          <ScrollView
            role="main"
            tabIndex={0}
            style={{ flex: 1 }}
            contentContainerStyle={{
              padding: wide ? 40 : 18,
              paddingBottom: 120,
              paddingLeft: (wide ? 40 : 18) + (wide ? 0 : insets.left),
              paddingRight: (wide ? 40 : 18) + insets.right,
            }}
          >
            {page === 'overview' ? <Overview t={t} /> : null}
            {page === 'theme' ? <ThemeSection t={t} palette={palette} scheme={scheme} onPalette={setPalette} /> : null}
            {page === 'states' ? <StatesSection t={t} /> : null}
            {page === 'grid' ? <GridSection t={t} /> : null}
            {page === 'controls' ? <ControlsSection t={t} palette={palette} scheme={scheme} /> : null}
            {page === 'icons' ? <IconsSection t={t} /> : null}
          </ScrollView>
        </View>
      </GestureHandlerRootView>
    </VesselProvider>
  )
}
