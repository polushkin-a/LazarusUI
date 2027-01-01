// The tones a Badge and an Avatar come in, as a theme's colour pairs.
import type { Theme } from '@unspoken/vessel-ui-core'

export type Tone = 'pc' | 'primary' | 'alert' | 'ok' | 'warn' | 'crit' | 'tertiary' | 'neutral'
export const tones = (t: Theme): Record<Tone, { bg: string; fg: string }> => ({
  pc: { bg: t.pc, fg: t.onPc },
  primary: { bg: t.primary, fg: t.onPrimary },
  alert: { bg: t.crit, fg: t.onStatus },
  ok: { bg: t.okC, fg: t.ok },
  warn: { bg: t.warnC, fg: t.warn },
  crit: { bg: t.critC, fg: t.crit },
  tertiary: { bg: t.tc, fg: t.onTc },
  neutral: { bg: t.s3, fg: t.onVar },
})
