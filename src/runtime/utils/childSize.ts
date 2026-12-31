/** Legacy Air slots that pass a single size prop to a child. fileSize is CSS. */
export function isChildSize(slot: string): boolean {
  return /(?:avatar|badge|chip|kbds)Size$/i.test(slot)
}
