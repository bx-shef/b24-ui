/** Legacy Air slots that pass a single size prop to a child. fileSize is CSS. */
export function isChildSize(slot: string): boolean {
  return /(?:avatar|badge|chip|kbds)Size$/i.test(slot)
}

/** Child props are semantic values even if stored as a list in a legacy theme. */
export function isChildProp(slot: string): boolean {
  return slot === 'kbdsAccent' || isChildSize(slot)
}
