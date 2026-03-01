/**
 * NvxEditor — Main canvas component wrapping tldraw with NVX custom shapes
 *
 * - Removes all default tldraw shape tools (keeps select, hand, eraser)
 * - Registers all NVX tools in the toolbar with lucide icons
 * - Integrates the NvxEditOverlay for editing shapes
 * - Page frame with A4 dimensions, centered on startup
 */

import { useCallback, useEffect, useMemo } from 'react'
import {
  Tldraw,
  DefaultToolbar,
  ToolbarItem,
  useTools,
  useEditor,
  DefaultSizeStyle,
  DefaultDashStyle,
  type Editor,
  type TLUiOverrides,
  type TLComponents,
  type TLUiToolItem,
} from 'tldraw'
import 'tldraw/tldraw.css'
import {
  Type,
  Superscript,
  CodeXml,
  ChartSpline,
  Table,
  Slash,
  ArrowUpRight,
  FlaskConical,
  Music,
  Shapes,
  Square,
  Circle,
  Badge,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { nvxShapeUtils, nvxTools } from '@/shapes'
import { useThemeStore, isDarkFlavor } from '@/store/theme'
import { useEditorStore } from '@/store/editor'
import { NvxEditOverlay } from './NvxEditOverlay'
import { NvxPageNav } from './NvxPageNav'

// ── A4 page dimensions in px (at 96 DPI) ──────────────────────────────

const PAGE_W = 794  // 210mm ≈ 794px
const PAGE_H = 1123 // 297mm ≈ 1123px

// ── Tool metadata (id → label, kbd, icon) ─────────────────────────────

interface ToolMeta { id: string; label: string; kbd?: string; icon: LucideIcon }

const NVX_TOOL_META: ToolMeta[] = [
  // Content tools
  { id: 'nvx-text',      label: 'Text',      kbd: 't', icon: Type },
  { id: 'nvx-equation',  label: 'Equation',  kbd: 'q', icon: Superscript },
  { id: 'nvx-codeblock', label: 'Code',      kbd: 'j', icon: CodeXml },
  { id: 'nvx-graph',     label: 'Graph',     kbd: 'g', icon: ChartSpline },
  { id: 'nvx-table',     label: 'Table',     kbd: 'b', icon: Table },
  // Geo shapes
  { id: 'nvx-rectangle', label: 'Rectangle',           icon: Square },
  { id: 'nvx-ellipse',   label: 'Ellipse',             icon: Circle },
  { id: 'nvx-cloud',     label: 'Cloud',               icon: Badge },
  // Drawing tools
  { id: 'nvx-line',      label: 'Line',      kbd: 'l', icon: Slash },
  { id: 'nvx-arrow',     label: 'Arrow',     kbd: 'a', icon: ArrowUpRight },
  // Compound tools
  { id: 'nvx-chemical',  label: 'Chemical',  kbd: 'c', icon: FlaskConical },
  { id: 'nvx-music',     label: 'Music',     kbd: 'm', icon: Music },
  { id: 'nvx-diagram',   label: 'Diagram',   kbd: 'd', icon: Shapes },
]

// ── UI overrides: register all NVX tools ──────────────────────────────

const nvxUiOverrides: TLUiOverrides = {
  tools(editor, tools) {
    for (const meta of NVX_TOOL_META) {
      const item: TLUiToolItem = {
        id: meta.id,
        icon: 'color' as any,
        label: meta.label as any,
        onSelect() { editor.setCurrentTool(meta.id) },
      }
      if (meta.kbd) item.kbd = meta.kbd
      tools[meta.id] = item
    }
    return tools
  },
}

// ── Custom NVX tool button (matches tldraw's native button styling) ──

function NvxToolButton({ meta }: { meta: ToolMeta }) {
  const editor = useEditor()
  const currentToolId = editor.getCurrentToolId()
  const isActive = currentToolId === meta.id
  const Icon = meta.icon

  return (
    <button
      className={`tlui-button tlui-button__tool ${isActive ? 'tlui-button--active' : ''}`}
      title={`${meta.label}${meta.kbd ? ` (${meta.kbd.toUpperCase()})` : ''}`}
      onClick={() => editor.setCurrentTool(meta.id)}
      data-testid={`tools.${meta.id}`}
      data-state={isActive ? 'selected' : 'deselected'}
    >
      <Icon size={18} className="tlui-button__icon" style={{ color: 'currentColor' }} />
    </button>
  )
}

// ── Custom toolbar rendering: select + hand + eraser + NVX tools ──────

function NvxCustomToolbar(props: any) {
  const tools = useTools()

  return (
    <DefaultToolbar {...props}>
      {/* Built-in tools we want to keep */}
      {tools['select']  && <ToolbarItem tool="select" />}
      {tools['hand']    && <ToolbarItem tool="hand" />}
      {tools['eraser']  && <ToolbarItem tool="eraser" />}

      {/* Separator */}
      <div className="nvx-toolbar-sep" />

      {/* All NVX tools with lucide icons */}
      {NVX_TOOL_META.map((meta) => (
        <NvxToolButton key={meta.id} meta={meta} />
      ))}
    </DefaultToolbar>
  )
}

// ── Page frame background ─────────────────────────────────────────────

function PageBackground() {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: 'var(--color-ctp-crust)',
        zIndex: -1,
      }}
    />
  )
}

// Page frame rendered on the tldraw canvas (A4 page border)
function OnTheCanvasPage() {
  return (
    <div
      className="nvx-page-frame"
      style={{ width: PAGE_W, height: PAGE_H }}
    />
  )
}

// ── NvxEditor component ────────────────────────────────────────────────

export function NvxEditor() {
  const flavor = useThemeStore((s) => s.flavor)
  const mode = useEditorStore((s) => s.mode)
  const setTldrawEditor = useEditorStore((s) => s.setTldrawEditor)

  const components = useMemo<TLComponents>(() => {
    const hideUI = mode === 'view'
    return {
      Toolbar: hideUI ? null : NvxCustomToolbar,
      Background: PageBackground,
      OnTheCanvas: OnTheCanvasPage,
      // Remove unused default tldraw chrome
      HelpMenu: null,
      DebugPanel: null,
      DebugMenu: null,
      // In view mode, hide everything
      ...(hideUI
        ? {
            StylePanel: null,
            NavigationPanel: null,
            ActionsMenu: null,
            ZoomMenu: null,
            QuickActions: null,
            HelperButtons: null,
            MenuPanel: null,
            TopPanel: null,
            Minimap: null,
          }
        : {}),
    }
  }, [mode])

  const handleMount = useCallback(
    (editor: Editor) => {
      setTldrawEditor(editor)
      editor.updateInstanceState({ isFocused: true })

      // Sync theme
      const dark = isDarkFlavor(flavor)
      editor.user.updateUserPreferences({ colorScheme: dark ? 'dark' : 'light' })

      // In view mode, set read-only
      if (mode === 'view') {
        editor.updateInstanceState({ isReadonly: true })
      }

      // Set default styles: small stroke (thinner lines/arrows), solid dash
      editor.setStyleForNextShapes(DefaultSizeStyle, 's')
      editor.setStyleForNextShapes(DefaultDashStyle, 'solid')

      // Center the page frame on startup at 100% zoom
      requestAnimationFrame(() => {
        const pageCenterX = PAGE_W / 2
        const pageCenterY = 60 // near top with some padding
        editor.setCamera({ x: -pageCenterX + editor.getViewportScreenBounds().width / 2, y: -pageCenterY, z: 1 })
      })
    },
    [flavor, mode, setTldrawEditor],
  )

  // Sync tldraw theme whenever flavor changes
  useEffect(() => {
    const editor = useEditorStore.getState().tldrawEditor
    if (!editor) return
    const dark = isDarkFlavor(flavor)
    editor.user.updateUserPreferences({ colorScheme: dark ? 'dark' : 'light' })
  }, [flavor])

  // Sync readonly state when mode changes
  useEffect(() => {
    const editor = useEditorStore.getState().tldrawEditor
    if (!editor) return
    editor.updateInstanceState({ isReadonly: mode === 'view' })
  }, [mode])

  return (
    <div className="nvx-editor-wrapper">
      <Tldraw
        shapeUtils={nvxShapeUtils}
        tools={nvxTools}
        overrides={nvxUiOverrides}
        components={components}
        onMount={handleMount}
        autoFocus
      />
      <NvxEditOverlay />
      <NvxPageNav />
    </div>
  )
}
