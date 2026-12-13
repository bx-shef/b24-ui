/**
 * Russian-aware wrapper for the `search` function `useSearchCollection` (from
 * `@nuxt/content`) hands to `ContentSearch`.
 *
 * `@nuxt/content` indexes search sections in SQLite FTS5 with the default
 * `unicode61` tokenizer and turns a query into `"word1"* "word2"*`: every word
 * is a prefix of the exact typed form, and every word is required in the same
 * section. Russian inflects, so «сделок» never finds «сделки», «кнопок» never
 * finds «кнопка», «темная» never finds «тёмная» — and one such word empties
 * the whole result (#271).
 *
 * The index itself is out of reach (it lives inside `@nuxt/content`), so the
 * fix is on the query side and goes through the same `search` function:
 *
 * 1. every word is cut down to its stem — a light Snowball (Porter) Russian
 *    stemmer plus two fixes for the fleeting vowel (`кнопок` → `кноп`,
 *    `настроек` → `настрой`) — and searched as a prefix, so the stem matches
 *    every form of the word;
 * 2. `ё` and `е` are folded in the query, and each stem with `е` is also
 *    searched with `ё` in its place (the docs write `ё`, readers type `е`);
 * 3. prepositions and other short service words are dropped while anything
 *    else is left;
 * 4. the sections holding every word come first, in the index's own BM25 order
 *    (title weighs more than text); sections holding only some of the words
 *    follow, more words first — so a query never ends empty because of one
 *    word the docs phrase differently.
 *
 * Latin words and numbers pass through as they are (a trailing plural `s` aside),
 * so English and API-name queries behave as before.
 *
 * The file has no imports: neighbour projects that copy the docs template may
 * copy it as is.
 */

/** One search hit, structurally the same as `ContentSearchResult`. */
export interface MorphologySearchResult {
  id: string
  title: string
  titles: string[]
  level: number
  content: string
  rank?: number
  snippets?: {
    title?: string
    content?: string
  }
}

/** Search options, structurally the same as `ContentSearchOptions`. */
export interface MorphologySearchOptions {
  limit?: number
  snippet?: {
    columns?: ('title' | 'content')[]
    around?: number
    tag?: string
  }
}

/** A search function: `useSearchCollection().search` or anything shaped like it. */
export type MorphologySearchFn<R extends MorphologySearchResult = MorphologySearchResult> = (query: string, opts?: MorphologySearchOptions) => Promise<R[]>

/** Options of {@link withSearchMorphology}. */
export interface SearchMorphologyOptions {
  /**
   * Rows fetched per stem when the words are looked up one by one (for partial
   * matches and `ё` variants). Larger finds more partial matches for very
   * common words at the cost of moving more rows out of SQLite.
   * @defaultValue 200
   */
  termLimit?: number
  /**
   * Words dropped from the query while at least one other word is left.
   * @defaultValue `SEARCH_STOP_WORDS`
   */
  stopWords?: ReadonlySet<string>
  /**
   * Turns one lower-cased word into the prefixes searched for it.
   * @defaultValue `searchPrefixes`
   */
  prefixes?: (word: string) => string[]
}

/** One query word and the prefixes it is searched by. */
export interface SearchTerm {
  /** The word as typed, lower-cased. */
  word: string
  /** Prefixes searched for it; the first is the main one. */
  prefixes: string[]
}

/**
 * Prepositions, conjunctions, particles and a few English articles. They carry
 * no meaning for a docs search and, being prefixes, `в`* or `с`* match almost
 * any section — which turns an AND query into noise.
 */
export const SEARCH_STOP_WORDS: ReadonlySet<string> = new Set([
  'а', 'без', 'бы', 'в', 'во', 'вот', 'да', 'для', 'до', 'же', 'за', 'и', 'из', 'или', 'к', 'как', 'ко', 'ли', 'на',
  'над', 'не', 'ни', 'но', 'о', 'об', 'обо', 'от', 'по', 'под', 'при', 'про', 'с', 'со', 'то', 'у', 'что', 'чтобы',
  'это', 'a', 'an', 'and', 'for', 'in', 'of', 'on', 'or', 'the', 'to', 'with'
])

const VOWELS = 'аеиоуыэюя'

const PERFECTIVE_GERUND_1 = ['вшись', 'вши', 'в']
const PERFECTIVE_GERUND_2 = ['ившись', 'ывшись', 'ивши', 'ывши', 'ив', 'ыв']
const ADJECTIVE = ['ими', 'ыми', 'его', 'ого', 'ему', 'ому', 'ее', 'ие', 'ые', 'ое', 'ей', 'ий', 'ый', 'ой', 'ем', 'им', 'ым', 'ом', 'их', 'ых', 'ую', 'юю', 'ая', 'яя', 'ою', 'ею']
const PARTICIPLE_1 = ['ем', 'нн', 'вш', 'ющ', 'щ']
const PARTICIPLE_2 = ['ивш', 'ывш', 'ующ']
const REFLEXIVE = ['ся', 'сь']
const VERB_1 = ['ешь', 'нно', 'ете', 'йте', 'ла', 'на', 'ли', 'ем', 'ло', 'но', 'ет', 'ют', 'ны', 'ть', 'й', 'л', 'н']
const VERB_2 = ['ейте', 'уйте', 'ила', 'ыла', 'ена', 'ите', 'или', 'ыли', 'ило', 'ыло', 'ено', 'ует', 'уют', 'ены', 'ить', 'ыть', 'ишь', 'ей', 'уй', 'ил', 'ыл', 'им', 'ым', 'ен', 'ят', 'ит', 'ыт', 'ую', 'ю']
const NOUN = ['иями', 'ями', 'ами', 'ией', 'иям', 'ием', 'иях', 'ев', 'ов', 'ие', 'ье', 'еи', 'ии', 'ей', 'ой', 'ий', 'ям', 'ем', 'ам', 'ом', 'ах', 'ях', 'ию', 'ью', 'ия', 'ья', 'а', 'е', 'и', 'й', 'о', 'у', 'ы', 'ь', 'ю', 'я']
const SUPERLATIVE = ['ейше', 'ейш']
const DERIVATIONAL = ['ость', 'ост']

const byLength = (list: string[]) => [...list].sort((a, b) => b.length - a.length)

const SORTED = {
  gerund1: byLength(PERFECTIVE_GERUND_1),
  gerund2: byLength(PERFECTIVE_GERUND_2),
  adjective: byLength(ADJECTIVE),
  participle1: byLength(PARTICIPLE_1),
  participle2: byLength(PARTICIPLE_2),
  reflexive: byLength(REFLEXIVE),
  verb1: byLength(VERB_1),
  verb2: byLength(VERB_2),
  noun: byLength(NOUN),
  superlative: byLength(SUPERLATIVE),
  derivational: byLength(DERIVATIONAL)
}

/** Index right after the first vowel that follows a non-vowel, from `from`. */
function regionAfter(word: string, from: number): number {
  for (let i = from + 1; i < word.length; i++) {
    if (!VOWELS.includes(word[i]!) && VOWELS.includes(word[i - 1]!)) {
      return i + 1
    }
  }
  return word.length
}

/**
 * Longest ending from `endings` the word ends with inside its region; endings
 * of a "group 1" must also follow `а` or `я` inside the region. Returns the
 * word without it, or `null` when none fits.
 */
function strip(word: string, start: number, endings: string[], afterAYa = false): string | null {
  for (const ending of endings) {
    if (!word.endsWith(ending)) continue
    const at = word.length - ending.length
    if (at < start) continue
    if (afterAYa) {
      const before = word[at - 1]
      if (at - 1 < start || (before !== 'а' && before !== 'я')) continue
    }
    return word.slice(0, at)
  }
  return null
}

/**
 * Snowball (Porter) stemmer for Russian, as published at snowballstem.org.
 * Expects a lower-cased word with `ё` already folded to `е`.
 *
 * @param word A lower-cased Russian word.
 * @returns The stem; the word itself when nothing can be removed.
 */
export function stemRussian(word: string): string {
  const rv = (() => {
    for (let i = 0; i < word.length; i++) {
      if (VOWELS.includes(word[i]!)) return i + 1
    }
    return word.length
  })()
  if (rv >= word.length) return word
  const r1 = regionAfter(word, 0)
  const r2 = regionAfter(word, r1)

  // Step 1
  let w = strip(word, rv, SORTED.gerund1, true) ?? strip(word, rv, SORTED.gerund2)
  if (w === null) {
    w = strip(word, rv, SORTED.reflexive) ?? word
    const adjective = strip(w, rv, SORTED.adjective)
    if (adjective !== null) {
      w = strip(adjective, rv, SORTED.participle1, true) ?? strip(adjective, rv, SORTED.participle2) ?? adjective
    } else {
      w = strip(w, rv, SORTED.verb1, true) ?? strip(w, rv, SORTED.verb2) ?? strip(w, rv, SORTED.noun) ?? w
    }
  }

  // Step 2
  if (w.endsWith('и') && w.length - 1 >= rv) w = w.slice(0, -1)

  // Step 3
  w = strip(w, Math.max(r2, rv), SORTED.derivational) ?? w

  // Step 4
  if (w.endsWith('нн') && w.length - 1 >= rv) {
    w = w.slice(0, -1)
  } else {
    const superlative = strip(w, rv, SORTED.superlative)
    if (superlative !== null) {
      w = superlative.endsWith('нн') ? superlative.slice(0, -1) : superlative
    } else if (w.endsWith('ь') && w.length - 1 >= rv) {
      w = w.slice(0, -1)
    }
  }

  return w
}

const CYRILLIC = /\p{Script=Cyrillic}/u
const LATIN_ONLY = /^[a-z]+$/
const VERBAL_NOUN = /[еа]ни(?:[еийюя]|ем|ям|ях|ями|ей)$/
const CONSONANT_O_E_K = /[^аеиоуыэюяйь][ое]к$/
const VOWEL_E_K = /[аеиоуыэюя]ек$/
const CONSONANT_K = /[^аеиоуыэюяь]к$/

/**
 * Prefixes one word is searched by: its stem as the main one, then the stem
 * with each `е` written as `ё`. A stem shorter than three letters is too broad
 * as a prefix, so the word is used whole instead.
 *
 * @param word A lower-cased word.
 * @returns The prefixes, main one first, without duplicates.
 */
export function searchPrefixes(word: string): string[] {
  if (!CYRILLIC.test(word)) {
    // `buttons` → `button`; `class` stays a prefix of itself either way
    if (LATIN_ONLY.test(word) && word.length > 4 && word.endsWith('s') && !word.endsWith('ss')) {
      return [word.slice(0, -1)]
    }
    return [word]
  }

  const folded = word.replace(/ё/g, 'е')
  let stem = stemRussian(folded)
  // A fleeting vowel before `к`: кнопка — кнопок, список — списка, настройка
  // — настроек. The stem is cut before the vowel and the `к` (and a `й` the
  // vowel replaces), so either form of the query finds either form in the text.
  // A verbal noun reaches the verb: обновление → обнов (обновить),
  // сообщение → сообщ (сообщить); the `л` after a labial goes too.
  if (VERBAL_NOUN.test(folded) && /[еа]н$/.test(stem) && stem.length >= 6) {
    stem = stem.slice(0, -2).replace(/([бвмпф])л$/, '$1')
  } else if (stem.length >= 6 && CONSONANT_O_E_K.test(stem)) {
    stem = stem.slice(0, -2)
  } else if (stem.length >= 5 && VOWEL_E_K.test(stem)) {
    stem = stem.slice(0, -2)
  } else if (stem.length >= 5 && CONSONANT_K.test(stem)) {
    stem = stem.slice(0, -1).replace(/й$/, '')
  }
  if (stem.length < 3) {
    stem = folded
  }

  const prefixes = [stem]
  for (let i = 0; i < stem.length; i++) {
    if (stem[i] === 'е') {
      prefixes.push(`${stem.slice(0, i)}ё${stem.slice(i + 1)}`)
    }
  }
  return prefixes
}

/**
 * Splits a query into words the way FTS5 `unicode61` tokenizes text — runs of
 * letters and digits — drops stop words while anything else is left, removes
 * repeats and maps each word to its prefixes.
 *
 * @param query The query as typed.
 * @param options Stop words and the prefix function.
 * @returns The words with their prefixes; empty when the query has no word.
 */
export function searchTerms(query: string, options: Pick<SearchMorphologyOptions, 'stopWords' | 'prefixes'> = {}): SearchTerm[] {
  const stopWords = options.stopWords ?? SEARCH_STOP_WORDS
  const prefixes = options.prefixes ?? searchPrefixes
  const words = [...new Set(query.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])]
  const meaningful = words.filter(word => !stopWords.has(word))
  return (meaningful.length ? meaningful : words).map(word => ({ word, prefixes: [...new Set(prefixes(word))] }))
}

const fold = (value: string) => value.toLowerCase().replace(/ё/g, 'е')

/**
 * Wraps every word of `text` that starts with one of `prefixes` in `tag`.
 * Comparison ignores case and `ё`/`е`, like the search itself.
 */
function markWords(text: string, prefixes: string[], tag: string): string {
  const folded = prefixes.map(fold)
  return text.replace(/[\p{L}\p{N}]+/gu, word => folded.some(prefix => fold(word).startsWith(prefix)) ? `<${tag}>${word}</${tag}>` : word)
}

/** Whether a word of `text` starts with one of `prefixes`, ignoring case and `ё`/`е`. */
function hasWord(text: string, prefixes: string[]): boolean {
  const folded = prefixes.map(fold)
  return (text.match(/[\p{L}\p{N}]+/gu) ?? []).some(word => folded.some(prefix => fold(word).startsWith(prefix)))
}

/**
 * A fragment of `content` of at most `around` words around the densest run of
 * hits, with the hits marked — the shape FTS5 `snippet()` returns.
 */
function contentSnippet(content: string, prefixes: string[], around: number, tag: string): string {
  const folded = prefixes.map(fold)
  const words = [...content.matchAll(/[\p{L}\p{N}]+/gu)]
  if (!words.length) return content
  const hits = words.map(match => folded.some(prefix => fold(match[0]).startsWith(prefix)) ? 1 : 0)
  let best = 0
  let bestCount = -1
  let count = 0
  for (let i = 0; i < words.length; i++) {
    count += hits[i]!
    if (i >= around) count -= hits[i - around]!
    const start = Math.max(0, i - around + 1)
    if (count > bestCount) {
      bestCount = count
      best = start
    }
  }
  const from = best === 0 ? 0 : words[best]!.index!
  const lastWord = words[Math.min(words.length, best + around) - 1]!
  const to = lastWord.index! + lastWord[0].length
  const body = markWords(content.slice(from, to), prefixes, tag)
  return `${from > 0 ? '...' : ''}${body}${to < content.length ? '...' : ''}`
}

/** Share of a page's own rank a section gets for a word only the page has. */
const PAGE_CONTEXT_WEIGHT = 0.5

/** Rank multiplier for a section that has the word in the form typed. */
const TYPED_FORM_WEIGHT = 1.3

interface Hit<R> {
  row: R
  terms: Set<number>
  rank: number
  rankByTerm: Map<number, number>
  exact: boolean
}

/**
 * Makes a `useSearchCollection` search understand Russian queries of several
 * words — see the top of this file for what changes and why.
 *
 * ```ts
 * const { status, search: searchIndex, init } = useSearchCollection('docs')
 * const search = withSearchMorphology(searchIndex)
 * // <B24ContentSearch :search="search" :search-status="status" … />
 * ```
 *
 * @param search The search function to wrap, e.g. `useSearchCollection().search`.
 * @param options Per-stem row limit, stop words, prefix function.
 * @remarks Queries over 200 UTF-16 code units or ten search words use the
 * index directly. Morphology searches up to three prefixes per word and
 * can also look up the original spelling and the combined query.
 * Sanitize result snippets before rendering them as HTML.
 * @returns A search function with the same signature.
 */
export function withSearchMorphology<R extends MorphologySearchResult>(search: MorphologySearchFn<R>, options: SearchMorphologyOptions = {}): MorphologySearchFn<R> {
  const termLimit = options.termLimit ?? 200

  return async (query, opts = {}) => {
    if (query.length > 200) {
      return search(query, opts)
    }

    const searchWords = searchTerms(query, options)
    if (!searchWords.length || searchWords.length > 10) {
      return search(query, opts)
    }

    const terms = searchWords.map(term => ({
      ...term,
      prefixes: term.prefixes.slice(0, 3)
    }))
    const limit = opts.limit ?? 20
    const tag = (opts.snippet?.tag ?? 'mark').replace(/[^a-z0-9]/gi, '') || 'mark'

    // Every word required, in the index's BM25 order — the main prefixes in
    // one query, exactly as `@nuxt/content` would run them.
    const exactQuery = terms.length > 1 ? search(terms.map(term => term.prefixes[0]).join(' '), { limit }) : Promise.resolve([])
    // Each prefix on its own: partial matches and the `ё` spellings.
    // The word as typed is looked up too and weighs more, so a section with the
    // very form the reader typed stays ahead of one that only shares the stem.
    const lookups = terms.flatMap((term, index) => [
      ...term.prefixes.map(prefix => ({ index, weight: 1, prefix })),
      ...(term.prefixes.includes(term.word) ? [] : [{ index, weight: TYPED_FORM_WEIGHT, prefix: term.word }])
    ]).map(({ index, weight, prefix }) => ({ index, weight, rows: search(prefix, { limit: Math.max(termLimit, limit) }) }))

    const hits = new Map<string, Hit<R>>()
    for (const row of await exactQuery) {
      hits.set(row.id, { row, terms: new Set(terms.map((_, i) => i)), rank: row.rank ?? 0, rankByTerm: new Map(), exact: true })
    }
    for (const { index, weight, rows } of lookups) {
      for (const row of await rows) {
        const hit = hits.get(row.id) ?? { row, terms: new Set<number>(), rank: 0, rankByTerm: new Map<number, number>(), exact: false }
        hits.set(row.id, hit)
        hit.terms.add(index)
        const rank = (row.rank ?? 0) * weight
        const previous = hit.rankByTerm.get(index)
        if (previous === undefined || rank < previous) hit.rankByTerm.set(index, rank)
      }
    }
    for (const hit of hits.values()) {
      // A section the one-query AND found keeps that rank unless every word's
      // own lookup reached it too (a lookup takes up to `Math.max(termLimit, limit)` rows).
      if (hit.exact && hit.rankByTerm.size < terms.length) continue
      hit.rank = [...hit.rankByTerm.values()].reduce((sum, rank) => sum + rank, 0)
      if (hit.exact) continue
      // A section is read in the context of its page: «цвета кнопок» is the
      // «Цвет» section of the page whose title or description says «кнопка».
      // Words only the page has count for the section, at half the weight.
      const page = terms.length > 1 && hit.row.id.includes('#') ? hits.get(hit.row.id.split('#')[0]!) : undefined
      for (const [index, rank] of page?.rankByTerm ?? []) {
        if (hit.terms.has(index)) continue
        hit.terms.add(index)
        hit.rank += rank * PAGE_CONTEXT_WEIGHT
      }
    }

    // Of several words, a section whose heading holds more of them comes first:
    // «Настройка темы» beats a short section that says «настройка» and sits on
    // a page about the theme. A page's heading is its title and description
    // (component pages are titled in English and described in Russian).
    const headline = (row: R) => row.level === 1 ? `${row.title} ${row.content}` : row.title
    const inTitle = (hit: Hit<R>) => terms.length > 1 ? terms.filter(term => hasWord(headline(hit.row), term.prefixes)).length : 0
    const ordered = [...hits.values()]
      .map(hit => ({ hit, title: inTitle(hit) }))
      .sort((a, b) => (b.hit.terms.size - a.hit.terms.size) || (b.title - a.title) || (a.hit.rank - b.hit.rank))
      .slice(0, limit)
      .map(({ hit }) => hit)

    const allPrefixes = terms.flatMap(term => term.prefixes)
    const columns = opts.snippet ? (opts.snippet.columns ?? ['content']) : []
    const around = Number(opts.snippet?.around) || 30

    return ordered.map(({ row, rank }) => {
      const { snippets: _snippets, ...rest } = row
      return {
        ...rest,
        rank,
        ...(columns.length && {
          snippets: {
            ...(columns.includes('title') && { title: markWords(row.title, allPrefixes, tag) }),
            ...(columns.includes('content') && { content: contentSnippet(row.content, allPrefixes, around, tag) })
          }
        })
      } as R
    })
  }
}
