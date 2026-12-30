// #304, #647. Air uses opaque white on these fills. Track their actual contrast
// separately from the 4.5:1 accessibility target; never compare rounded values.
const minimum = {
  light: { success: 2.066697833346955, alert: 3.1170601926617874 },
  dark: { success: 2.872023640052666, alert: 3.6559068963660084 }
}

export function contrastResult(theme, { id, white, hasFill, ratio }) {
  if (!Number.isFinite(ratio) || ratio < 1 || ratio > 21) throw new Error('Invalid contrast measurement')
  const label = `${theme}/${id}: ${ratio.toFixed(2)}:1`
  if (id === 'secondary') {
    if (ratio < 4.5) throw new Error(`${label} below 4.5:1`)
    return label
  }
  const floor = minimum[theme]?.[id]
  if (!Number.isFinite(floor) || !hasFill || !white) throw new Error(`${label} expected a fill and opaque white text`)
  if (ratio + 1e-10 < floor) throw new Error(`${label} below Air baseline ${floor}:1`)
  return ratio < 4.5 ? `${label} — Air, below 4.5:1 by ${(4.5 - ratio).toFixed(2)}` : label
}
