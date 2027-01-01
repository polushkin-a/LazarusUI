// The marks of a slider's track, for Slider, RangeSlider and Fader: a tick on the track, and the labels in a row under
// it, each at the place of its mark. Parts: .vsl-marks (the row) · __label[data-edge] · __tick[data-over][data-long].
import type { Ruler } from '@unspoken/vessel-ui-core/internal'
import type { CSSVars } from '../system'
import './marks.css'

type Marks = Ruler['marks']

/** The ticks on the track; none at its very ends. `fill`: the filled part, 0–100. */
export function MarkTicks({ marks, fill }: { marks: Marks; fill: { from: number; to: number } }) {
  return (
    marks
      // None under a handle, or where the fill starts.
      .filter((m) => m.at > 0 && m.at < 100 && m.at !== fill.from && m.at !== fill.to)
      .map((m) => (
        <span
          key={m.value}
          className="vsl-marks__tick"
          data-over={(m.at > fill.from && m.at < fill.to) || undefined}
          data-long={m.label ? '' : undefined}
          style={{ '--_t': `${m.at}%` } as CSSVars}
        />
      ))
  )
}

export function MarkLabels({ marks }: { marks: Marks }) {
  if (!marks.some((m) => m.label)) return null
  return (
    // The slider says its value itself.
    <div className="vsl-marks" aria-hidden>
      {marks.map(
        (m) =>
          m.label && (
            <span
              key={m.value}
              className="vsl-marks__label"
              data-edge={m.at <= 0 ? 'start' : m.at >= 100 ? 'end' : undefined}
              style={{ '--_t': `${m.at}%` } as CSSVars}
            >
              {m.label}
            </span>
          ),
      )}
    </div>
  )
}
