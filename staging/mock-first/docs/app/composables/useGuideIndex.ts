export function useGuideIndex() {
  return useAsyncData('guide-index', () =>
    queryCollection('guide').select('path', 'title', 'description').all()
  )
}
