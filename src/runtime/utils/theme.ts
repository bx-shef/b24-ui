import type { TVCompoundVariants, TVDefaultVariants, TVSlots } from '../types/tv'

/** Check the variant names and values at the declaration, before generating either adapter. */
export function defineTheme<S extends TVSlots, V extends Record<string, any>, T extends {
  slots: S
  variants?: V
}>(theme: T & {
  slots: S
  variants?: V
  defaultVariants?: TVDefaultVariants<NoInfer<V>>
  compoundVariants?: TVCompoundVariants<NoInfer<V>, NoInfer<S>, undefined>
}): T {
  return theme
}
