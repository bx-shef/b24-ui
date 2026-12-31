/** Simplify only indexed slot types, never the following prop or setup expressions. */
export function simplifySlotProps(code: string) {
  const setup = code.indexOf('<script setup')
  const end = setup === -1 ? code.length : setup
  return code.slice(0, end).replace(/\bb24ui:\s*\w+\['b24ui'\](?=\s*[,;}]|[ \t]*\r?\n\s*\w+\??:)/g, 'b24ui: object') + code.slice(end)
}
