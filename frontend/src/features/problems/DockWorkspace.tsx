// Draggable tab strips, keyboard-accessible splitters and reusable dock regions.
import { useRef, useState, type DragEvent, type ReactNode, type RefObject } from 'react'
import { BookOpen, History, ClipboardCheck, CodeXml, FlaskConical, ListPlus, Terminal, GripVertical, LayoutGrid, RotateCcw, X, type LucideIcon } from 'lucide-react'
import { tabIds, zones, type DockController, type TabId, type Zone } from './dockLayout'

const tabInfo: Record<TabId, { title: string; icon: LucideIcon }> = {
  statement: { title: 'Problem', icon: BookOpen },
  history: { title: 'Submissions', icon: History },
  submission: { title: 'Judgement', icon: ClipboardCheck },
  editor: { title: 'Editor', icon: CodeXml },
  example: { title: 'Test case', icon: FlaskConical },
  custom: { title: 'Custom Test', icon: ListPlus },
  run: { title: 'Run result', icon: Terminal },
}

export function DockMenu({ dock }: { dock: DockController }) {
  return (
    <details className="dock-menu">
      <summary className="work-tool" title="Workspace panels"><LayoutGrid size={16} /><span>Layout</span></summary>
      <div className="dock-menu-popover">
        <p>WORKSPACE PANELS</p>
        {tabIds.map(tab => {
          const { icon: Icon, title } = tabInfo[tab]
          const visible = zones.some(zone => dock.layout.groups[zone].includes(tab))
          return <button type="button" key={tab} onClick={() => visible ? dock.close(tab) : dock.open(tab)}>
            <Icon size={15} /><span>{title}</span><span className="dock-menu-check">{visible ? '✓' : '+'}</span>
          </button>
        })}
        <button type="button" className="dock-reset" onClick={dock.reset}><RotateCcw size={15} /> Reset layout</button>
      </div>
    </details>
  )
}

function Splitter({ axis, container, dock }: {
  axis: 'left' | 'upper'
  container: RefObject<HTMLDivElement | null>
  dock: DockController
}) {
  const [moving, setMoving] = useState(false)
  const vertical = axis === 'left'
  function position(clientX: number, clientY: number) {
    const rect = container.current?.getBoundingClientRect()
    if (!rect) return
    dock.resize(axis, (vertical ? (clientX - rect.left) / rect.width : (clientY - rect.top) / rect.height) * 100)
  }
  return <div
    className={'dock-splitter ' + (vertical ? 'dock-splitter-vertical' : 'dock-splitter-horizontal') + (moving ? ' is-moving' : '')}
    role="separator" tabIndex={0} aria-label={vertical ? 'Resize columns' : 'Resize rows'}
    aria-orientation={vertical ? 'vertical' : 'horizontal'} aria-valuenow={Math.round(dock.layout[axis])}
    aria-valuemin={vertical ? 22 : 25} aria-valuemax={vertical ? 78 : 80}
    onPointerDown={event => {
      event.preventDefault()
      event.currentTarget.setPointerCapture(event.pointerId)
      setMoving(true)
    }}
    onPointerMove={event => {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) position(event.clientX, event.clientY)
    }}
    onPointerUp={event => {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
      setMoving(false)
    }}
    onLostPointerCapture={() => setMoving(false)}
    onKeyDown={event => {
      const delta = event.key === (vertical ? 'ArrowLeft' : 'ArrowUp') ? -3
        : event.key === (vertical ? 'ArrowRight' : 'ArrowDown') ? 3 : 0
      if (delta) { event.preventDefault(); dock.resize(axis, dock.layout[axis] + delta) }
    }}
  ><span /></div>
}

export function DockWorkspace({ dock, render }: {
  dock: DockController
  render: (tab: TabId) => ReactNode
}) {
  const [dragging, setDragging] = useState<TabId | null>(null)
  const [over, setOver] = useState<Zone | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const right = useRef<HTMLDivElement>(null)
  const { groups, active, left, upper } = dock.layout
  const visible = (zone: Zone) => groups[zone].length > 0 || dragging !== null
  const leftVisible = visible('left')
  const upperVisible = visible('upper')
  const lowerVisible = visible('lower')
  const rightVisible = upperVisible || lowerVisible
  const endDrag = () => { setDragging(null); setOver(null) }

  function accept(event: DragEvent, zone: Zone, before?: TabId) {
    event.stopPropagation()
    event.preventDefault()
    const tab = event.dataTransfer.getData('text/plain') as TabId
    if (tabIds.includes(tab)) dock.move(tab, zone, before)
    endDrag()
  }

  function pane(zone: Zone) {
    const tabs = groups[zone]
    const current = active[zone]
    return <section key={zone} className={'dock-panel' + (over === zone ? ' dock-over' : '')}
      aria-label={zone === 'left' ? 'Left workspace' : zone === 'upper' ? 'Upper workspace' : 'Lower workspace'}
      onDragOver={event => {
        if (!dragging) return
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
        setOver(zone)
      }}
      onDragLeave={event => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(value => value === zone ? null : value)
      }}
      onDrop={event => accept(event, zone)}
    >
      <div className="dock-tabbar" role="tablist">
        {tabs.map(tab => {
          const { title, icon: Icon } = tabInfo[tab]
          const selected = current === tab
          return <div key={tab} className={'dock-tab-wrap' + (selected ? ' selected' : '')}
            draggable onDragStart={event => {
              event.dataTransfer.effectAllowed = 'move'
              event.dataTransfer.setData('text/plain', tab)
              setDragging(tab); setOver(zone)
            }}
            onDragEnd={endDrag}
            onDrop={event => accept(event, zone, tab)}
          >
            <button className="dock-tab" type="button" role="tab" aria-selected={selected} onClick={() => dock.open(tab)}>
              <Icon size={15} /><span>{title}</span>
            </button>
            <button type="button" className="dock-tab-close" aria-label={'Close ' + title}
              title={'Close ' + title} onClick={event => { event.stopPropagation(); dock.close(tab) }}><X size={12} /></button>
          </div>
        })}
        <span className="dock-grip" aria-hidden="true"><GripVertical size={15} /></span>
      </div>
      <div className={'dock-content' + (current === 'editor' ? ' dock-editor-content' : '')} role="tabpanel">
        {current ? render(current) : <div className="dock-drop-placeholder"><LayoutGrid size={27} /><b>Drop a tab here</b><span>Move a tab from another panel.</span></div>}
      </div>
    </section>
  }

  if (!leftVisible && !rightVisible) return <div className="dock-empty">
    <LayoutGrid size={32} /><h2>Make this space yours</h2><p>Reopen panels from Layout or restore the default workspace.</p>
    <button className="button secondary" onClick={dock.reset}><RotateCcw size={16} /> Restore layout</button>
  </div>

  return <div className={'dock-grid' + (dragging ? ' dock-dragging' : '')} ref={root}
    style={{ gridTemplateColumns: leftVisible && rightVisible ? `minmax(0, ${left}fr) 8px minmax(0, ${100-left}fr)` : 'minmax(0,1fr)' }}>
    {leftVisible && pane('left')}
    {leftVisible && rightVisible && <Splitter axis="left" container={root} dock={dock} />}
    {rightVisible && <div className="dock-right" ref={right}
      style={{ gridTemplateRows: upperVisible && lowerVisible ? `minmax(0,${upper}fr) 8px minmax(0,${100-upper}fr)` : 'minmax(0,1fr)' }}>
      {upperVisible && pane('upper')}
      {upperVisible && lowerVisible && <Splitter axis="upper" container={right} dock={dock} />}
      {lowerVisible && pane('lower')}
    </div>}
  </div>
}
