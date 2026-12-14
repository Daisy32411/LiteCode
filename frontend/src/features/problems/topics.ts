// Display names and catalog links for the tags stored by the backend.
const labels: Readonly<Partial<Record<string, string>>> = {
  arrays: 'Arrays',
  'binary-search': 'Binary Search',
  'dynamic-programming': 'Dynamic Programming',
  graphs: 'Graphs',
  greedy: 'Greedy',
  'hash-map': 'Hash Map',
  heap: 'Heap',
  math: 'Math',
  matrix: 'Matrix',
  'prefix-suffix': 'Prefix & Suffix',
  'sliding-window': 'Sliding Window',
  sorting: 'Sorting',
  stack: 'Stack',
  strings: 'Strings',
  'topological-sort': 'Topological Sort',
  'two-pointers': 'Two Pointers',
}

export function topicLabel(tag: string): string {
  return (Object.hasOwn(labels, tag) ? labels[tag] : undefined) ??
    tag.replace(/[-_]+/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase())
}

export function topicCatalogUrl(tag: string): string {
  return '/problems?' + new URLSearchParams({ tag }).toString()
}
