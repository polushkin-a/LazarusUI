import type { Ruler } from '@unspoken/vessel-ui-core/internal'

/** For TalkBack / VoiceOver (Slider, Fader): an adjustable named by its label, read as its display, swiped a
 * step at a time. No `onChange` = read-only. */
export function sliderA11y(
  label: string | undefined,
  { min, max, next }: Pick<Ruler, 'min' | 'max' | 'next'>,
  value: number,
  display: string,
  onChange: ((v: number) => void) | undefined,
) {
  const nudge = (way: 1 | -1) => {
    const v = next(value, way)
    if (onChange && v !== value) onChange(v)
  }
  return {
    accessible: true,
    accessibilityRole: 'adjustable' as const,
    accessibilityLabel: label,
    'aria-disabled': !onChange,
    // aria-* (RN ≥ 0.71): what react-native-web reads too, unlike accessibilityValue.
    'aria-valuemin': min,
    'aria-valuemax': max,
    'aria-valuenow': value,
    'aria-valuetext': display,
    accessibilityActions: [{ name: 'increment' }, { name: 'decrement' }],
    onAccessibilityAction: (e: { nativeEvent: { actionName: string } }) =>
      nudge(e.nativeEvent.actionName === 'increment' ? 1 : -1),
  }
}
