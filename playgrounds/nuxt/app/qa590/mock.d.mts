export function mockRest(options: { search?: string, latency?: number, aggregate?: boolean, fault?: string }): {
  calls: { method: string, params: Record<string, unknown> }[]
  call(method: string, params?: object, signal?: AbortSignal): Promise<{ result: Record<string, unknown> }>
}
export function matchingIds(key: string, operator: 'empty' | 'filled'): number[]
export function displayTitle(title: unknown): string
