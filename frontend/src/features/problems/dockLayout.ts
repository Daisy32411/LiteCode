// Persistent docking model: tabs may move between three resizable regions.
import { useCallback, useEffect, useState } from 'react'

export const tabIds = ['statement', 'history', 'submission', 'editor', 'example', 'custom', 'run'] as const
export type TabId = typeof tabIds[number]
export const zones = ['left', 'upper', 'lower'] as const
export type Zone = typeof zones[number]
export type DockLayout = {
  groups: Record<Zone, TabId[]>
  active: Record<Zone, TabId | null>
  left: number
  upper: number
}
const defaultZone: Record<TabId, Zone> = {
  statement: 'left', history: 'left', submission: 'left',
  editor: 'upper', example: 'lower', custom: 'lower', run: 'lower',
}
const key = 'litecode.workspace.dock.v3'
const previousKey = 'litecode.workspace.dock.v2'
export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

function initial(): DockLayout {
  return {
    groups: { left: ['statement', 'history', 'submission'], upper: ['editor'], lower: ['example', 'custom', 'run'] },
    active: { left: 'statement', upper: 'editor', lower: 'example' },
    left: 43, upper: 66,
  }
}
function read(): DockLayout {
  try {
    const current = localStorage.getItem(key)
    const stored = JSON.parse(current ?? localStorage.getItem(previousKey) ?? 'null') as DockLayout | null
    if (!stored || !stored.groups || !stored.active) return initial()
    const seen = new Set<TabId>()
    const groups = {} as DockLayout['groups']
    const active = {} as DockLayout['active']
    for (const zone of zones) {
      if (!Array.isArray(stored.groups[zone])) return initial()
      groups[zone] = stored.groups[zone].filter(tab => {
        if (!tabIds.includes(tab) || seen.has(tab)) return false
        seen.add(tab)
        return true
      })
      active[zone] = groups[zone].includes(stored.active[zone] as TabId) ? stored.active[zone] : groups[zone][0] ?? null
    }
    if (current === null && !seen.has('custom')) {
      const exampleZone = zones.find(zone => groups[zone].includes('example'))
      const runZone = zones.find(zone => groups[zone].includes('run'))
      if (exampleZone) groups[exampleZone].splice(groups[exampleZone].indexOf('example') + 1, 0, 'custom')
      else if (runZone) groups[runZone].splice(groups[runZone].indexOf('run'), 0, 'custom')
    }
    return {
      groups, active,
      left: Number.isFinite(stored.left) ? clamp(stored.left, 22, 78) : 43,
      upper: Number.isFinite(stored.upper) ? clamp(stored.upper, 25, 80) : 66,
    }
  } catch { return initial() }
}
function located(layout: DockLayout, tab: TabId): Zone | undefined {
  return zones.find(zone => layout.groups[zone].includes(tab))
}
export function useDockLayout() {
  const [layout, setLayout] = useState(read)
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(layout)) } catch { /* optional preference */ }
  }, [layout])

  const open = useCallback((tab: TabId) => setLayout(state => {
    const zone = located(state, tab) ?? defaultZone[tab]
    const groups = state.groups[zone].includes(tab) ? state.groups
      : { ...state.groups, [zone]: [...state.groups[zone], tab] }
    return { ...state, groups, active: { ...state.active, [zone]: tab } }
  }), [])
  const close = useCallback((tab: TabId) => setLayout(state => {
    const zone = located(state, tab)
    if (!zone) return state
    const before = state.groups[zone]
    const after = before.filter(value => value !== tab)
    return {
      ...state, groups: { ...state.groups, [zone]: after },
      active: { ...state.active, [zone]: state.active[zone] === tab
        ? after[Math.min(before.indexOf(tab), after.length - 1)] ?? null : state.active[zone] },
    }
  }), [])
  const move = useCallback((tab: TabId, destination: Zone, before?: TabId) => setLayout(state => {
    if (before === tab) return state
    const from = located(state, tab)
    const groups = Object.fromEntries(zones.map(zone => [zone, state.groups[zone].filter(value => value !== tab)])) as DockLayout['groups']
    const index = before ? groups[destination].indexOf(before) : -1
    groups[destination].splice(index < 0 ? groups[destination].length : index, 0, tab)
    const active = { ...state.active, [destination]: tab }
    if (from && from !== destination && active[from] === tab) active[from] = groups[from][0] ?? null
    return { ...state, groups, active }
  }), [])
  const resize = useCallback((axis: 'left' | 'upper', value: number) => {
    setLayout(state => ({ ...state, [axis]: clamp(value, axis === 'left' ? 22 : 25, axis === 'left' ? 78 : 80) }))
  }, [])
  const reset = useCallback(() => setLayout(initial()), [])
  return { layout, open, close, move, resize, reset }
}
export type DockController = ReturnType<typeof useDockLayout>
