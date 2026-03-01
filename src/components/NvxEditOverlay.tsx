/**
 * NvxEditOverlay — Central element editor overlay
 *
 * Opens when a user double-clicks an editable NVX shape.
 * Darkened/blurred backdrop, centered editing panel.
 *
 * BUG FIX: The previous version polled tldraw editing state every 100ms
 * and re-set localProps, creating a feedback loop that reset any typed input.
 * Now we capture props ONCE when editing starts and only commit on close.
 */

import { useState, useEffect, useCallback, useRef, type ReactNode } from 'react'
import { useEditorStore } from '@/store/editor'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import { X } from 'lucide-react'
import SmilesDrawer from 'smiles-drawer'

// CodeMirror imports for the code editor
import { EditorView, keymap, lineNumbers, highlightActiveLineGutter, highlightSpecialChars, drawSelection, highlightActiveLine, rectangularSelection, crosshairCursor } from '@codemirror/view'
import { EditorState, type Extension } from '@codemirror/state'
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import { syntaxHighlighting, defaultHighlightStyle, indentOnInput, bracketMatching, foldGutter, foldKeymap, LanguageSupport } from '@codemirror/language'
import { autocompletion, completionKeymap, closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete'
import { searchKeymap, highlightSelectionMatches } from '@codemirror/search'
import { javascript } from '@codemirror/lang-javascript'
import { python } from '@codemirror/lang-python'
import { cpp } from '@codemirror/lang-cpp'
import { css } from '@codemirror/lang-css'
import { html } from '@codemirror/lang-html'
import { java } from '@codemirror/lang-java'
import { json } from '@codemirror/lang-json'

// ── Types ──────────────────────────────────────────────────────────────

interface EditingState {
  id: string
  type: string
}

const EDITABLE_TYPES = new Set([
  'nvx-text', 'nvx-equation', 'nvx-codeblock', 'nvx-graph', 'nvx-table',
  'nvx-chemical', 'nvx-music', 'nvx-diagram',
])

const TYPE_LABELS: Record<string, string> = {
  'nvx-text': 'NVXText',
  'nvx-equation': 'NVXEquation',
  'nvx-codeblock': 'NVXCode',
  'nvx-graph': 'NVXGraph',
  'nvx-table': 'NVXTable',
  'nvx-chemical': 'NVXChemical',
  'nvx-music': 'NVXMusic',
  'nvx-diagram': 'NVXDiagram',
}

// ── Main overlay component ─────────────────────────────────────────────

export function NvxEditOverlay() {
  const [editing, setEditing] = useState<EditingState | null>(null)
  const [localProps, setLocalProps] = useState<Record<string, unknown>>({})
  // Track the shape id we captured props for — prevents re-capture
  const capturedForId = useRef<string | null>(null)

  // Detect when tldraw enters/exits editing mode
  useEffect(() => {
    const check = () => {
      const editor = useEditorStore.getState().tldrawEditor
      if (!editor) return

      const editingId = editor.getEditingShapeId()
      if (editingId) {
        const shape = editor.getShape(editingId)
        if (shape && EDITABLE_TYPES.has(shape.type)) {
          const idStr = shape.id as string

          // Only capture props ONCE per editing session
          if (capturedForId.current !== idStr) {
            capturedForId.current = idStr
            setLocalProps({ ...(shape.props as Record<string, unknown>) })
            setEditing({ id: idStr, type: shape.type })
          }
          return
        }
      }
      // No longer editing
      if (capturedForId.current !== null) {
        capturedForId.current = null
        setEditing(null)
      }
    }

    const interval = setInterval(check, 150)
    check()
    return () => clearInterval(interval)
  }, [])

  const handleClose = useCallback(() => {
    const editor = useEditorStore.getState().tldrawEditor
    if (editor && editing) {
      // Commit final props to shape
      editor.updateShape({
        id: editing.id as any,
        type: editing.type,
        props: localProps,
      })
      editor.setEditingShape(null)
    }
    capturedForId.current = null
    setEditing(null)
  }, [editing, localProps])

  const updateProp = useCallback((key: string, value: unknown) => {
    setLocalProps(prev => {
      const next = { ...prev, [key]: value }
      return next
    })
  }, [])

  // Debounced live-commit to shape
  useEffect(() => {
    if (!editing) return
    const editor = useEditorStore.getState().tldrawEditor
    if (!editor) return

    const timer = setTimeout(() => {
      editor.updateShape({
        id: editing.id as any,
        type: editing.type,
        props: localProps,
      })
    }, 300)

    return () => clearTimeout(timer)
  }, [localProps, editing])

  // Close on Escape
  useEffect(() => {
    if (!editing) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [editing, handleClose])

  if (!editing) return null

  const label = TYPE_LABELS[editing.type] || editing.type

  return (
    <div className="nvx-overlay-backdrop" onClick={handleClose}>
      <div className="nvx-overlay-panel" onClick={(e) => e.stopPropagation()}>
        <div className="nvx-overlay-header">
          <h2 className="nvx-overlay-title">Edit {label}</h2>
          <button className="nvx-overlay-close" onClick={handleClose} title="Close (Esc)">
            <X size={18} />
          </button>
        </div>
        <div className="nvx-overlay-body">
          <EditFields type={editing.type} props={localProps} onChange={updateProp} />
        </div>
      </div>
    </div>
  )
}

// ── Per-type editing fields ────────────────────────────────────────────

function EditFields({
  type,
  props,
  onChange,
}: {
  type: string
  props: Record<string, unknown>
  onChange: (key: string, value: unknown) => void
}) {
  switch (type) {
    case 'nvx-text':
      return <TextEditor props={props} onChange={onChange} />
    case 'nvx-equation':
      return <EquationEditor props={props} onChange={onChange} />
    case 'nvx-codeblock':
      return <CodeEditor props={props} onChange={onChange} />
    case 'nvx-graph':
      return <GraphEditor props={props} onChange={onChange} />
    case 'nvx-table':
      return <TableEditor props={props} onChange={onChange} />
    case 'nvx-chemical':
      return <ChemicalEditor props={props} onChange={onChange} />
    case 'nvx-music':
      return <MusicEditor props={props} onChange={onChange} />
    case 'nvx-diagram':
      return <DiagramEditor props={props} onChange={onChange} />
    default:
      return <div style={{ color: 'var(--color-ctp-subtext0)' }}>No editor available.</div>
  }
}

// ── Text editor (minimal — styling in tlui-style-panel) ────────────────

function TextEditor({ props, onChange }: EditorProps) {
  return (
    <div className="nvx-edit-fields">
      <Field label="Content (Markdown)">
        <textarea
          className="nvx-edit-textarea"
          value={(props.content as string) || ''}
          onChange={(e) => onChange('content', e.target.value)}
          rows={8}
          placeholder="Supports **bold**, *italic*, `code`, # headings, - lists..."
          spellCheck
        />
      </Field>
      <p style={{ fontSize: '11px', color: 'var(--color-ctp-subtext0)', margin: '4px 0 0' }}>
        Use the style panel on the right to change font, size, color, and alignment.
      </p>
    </div>
  )
}

// ── Equation editor ────────────────────────────────────────────────────

function EquationEditor({ props, onChange }: EditorProps) {
  // Preview using KaTeX for publication-quality rendering
  let previewHtml: string
  try {
    previewHtml = katex.renderToString(
      (props.latex as string) || '',
      {
        displayMode: (props.displayMode as string) !== 'inline',
        throwOnError: false,
      }
    )
  } catch {
    previewHtml = '<span style="color:red">Invalid LaTeX</span>'
  }

  return (
    <div className="nvx-edit-fields">
      <Field label="LaTeX">
        <input
          className="nvx-edit-input nvx-edit-input--mono"
          value={(props.latex as string) || ''}
          onChange={(e) => onChange('latex', e.target.value)}
          placeholder="e.g. E = mc^2"
          autoFocus
        />
      </Field>
      <Field label="Preview">
        <div
          className="nvx-edit-preview nvx-katex-render"
          dangerouslySetInnerHTML={{ __html: previewHtml }}
        />
      </Field>
      <div className="nvx-edit-row">
        <Field label="Display Mode">
          <SelectInput value={props.displayMode as string} onChange={(v) => onChange('displayMode', v)}
            options={[['display', 'Display (block)'], ['inline', 'Inline']]} />
        </Field>
      </div>
      <p style={{ fontSize: '11px', color: 'var(--color-ctp-subtext0)', margin: '4px 0 0' }}>
        Use the style panel on the right to change color and size.
      </p>
    </div>
  )
}

// ── CodeMirror language resolution ─────────────────────────────────────

function getLanguageExtension(lang: string): LanguageSupport | undefined {
  switch (lang) {
    case 'javascript': case 'typescript': return javascript({ typescript: lang === 'typescript', jsx: true })
    case 'python': return python()
    case 'cpp': return cpp()
    case 'css': return css()
    case 'html': return html()
    case 'java': return java()
    case 'json': return json()
    default: return undefined
  }
}

/** Catppuccin-aware CodeMirror theme */
const cmTheme = EditorView.theme({
  '&': { height: '100%', fontSize: '13px', background: 'var(--color-ctp-mantle)' },
  '.cm-content': { fontFamily: 'JetBrains Mono, Fira Code, monospace', caretColor: 'var(--color-ctp-text)', padding: '8px 0' },
  '.cm-gutters': { background: 'var(--color-ctp-crust)', borderRight: '1px solid var(--color-ctp-surface0)', color: 'var(--color-ctp-overlay0)' },
  '.cm-cursor': { borderLeftColor: 'var(--color-ctp-text)' },
  '.cm-activeLine': { background: 'var(--color-ctp-surface0)' },
  '.cm-activeLineGutter': { background: 'var(--color-ctp-surface0)' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground': { background: 'var(--color-ctp-surface1) !important' },
  '.cm-matchingBracket': { background: 'var(--color-ctp-surface2)', outline: '1px solid var(--color-ctp-overlay0)' },
})

/** Build the full extension set for a given language */
function buildExtensions(lang: string, onUpdate: (code: string) => void): Extension[] {
  const exts: Extension[] = [
    lineNumbers(),
    highlightActiveLineGutter(),
    highlightSpecialChars(),
    history(),
    foldGutter(),
    drawSelection(),
    indentOnInput(),
    bracketMatching(),
    closeBrackets(),
    autocompletion(),
    rectangularSelection(),
    crosshairCursor(),
    highlightActiveLine(),
    highlightSelectionMatches(),
    syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
    keymap.of([
      ...closeBracketsKeymap,
      ...defaultKeymap,
      ...searchKeymap,
      ...historyKeymap,
      ...foldKeymap,
      ...completionKeymap,
      indentWithTab,
    ]),
    cmTheme,
    EditorView.updateListener.of((update) => {
      if (update.docChanged) {
        onUpdate(update.state.doc.toString())
      }
    }),
  ]
  const langExt = getLanguageExtension(lang)
  if (langExt) exts.push(langExt)
  return exts
}

// ── Code block editor (CodeMirror) ─────────────────────────────────────

function CodeEditor({ props, onChange }: EditorProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<EditorView | null>(null)

  // Initialize / recreate CodeMirror when language changes
  useEffect(() => {
    if (!containerRef.current) return

    // Destroy previous instance
    viewRef.current?.destroy()

    const lang = (props.language as string) || 'javascript'
    const code = (props.code as string) || ''

    const state = EditorState.create({
      doc: code,
      extensions: buildExtensions(lang, (newCode) => onChange('code', newCode)),
    })

    viewRef.current = new EditorView({
      state,
      parent: containerRef.current,
    })

    return () => {
      viewRef.current?.destroy()
      viewRef.current = null
    }
    // Re-create when language changes; code updates go via the listener
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.language])

  return (
    <div className="nvx-edit-fields">
      <Field label="Language">
        <SelectInput value={props.language as string} onChange={(v) => onChange('language', v)}
          options={[
            ['javascript', 'JavaScript'], ['typescript', 'TypeScript'], ['python', 'Python'],
            ['cpp', 'C/C++'], ['java', 'Java'], ['html', 'HTML'], ['css', 'CSS'], ['json', 'JSON'],
          ]} />
      </Field>
      <Field label="Code">
        <div
          ref={containerRef}
          className="nvx-edit-codemirror"
          style={{ height: '300px', borderRadius: '6px', overflow: 'hidden', border: '1px solid var(--color-ctp-surface1)' }}
        />
      </Field>
      <Field label="Caption">
        <input
          className="nvx-edit-input"
          value={(props.caption as string) || ''}
          onChange={(e) => onChange('caption', e.target.value)}
          placeholder="Optional caption..."
        />
      </Field>
    </div>
  )
}

// ── Graph editor ───────────────────────────────────────────────────────

function GraphEditor({ props, onChange }: EditorProps) {
  let previewHtml: string
  try {
    previewHtml = katex.renderToString(
      (props.latex as string) || '',
      { displayMode: false, throwOnError: false }
    )
  } catch {
    previewHtml = '<span style="color:red">Invalid LaTeX</span>'
  }

  return (
    <div className="nvx-edit-fields">
      <Field label="Equation f(x) =">
        <input
          className="nvx-edit-input nvx-edit-input--mono"
          value={(props.latex as string) || ''}
          onChange={(e) => onChange('latex', e.target.value)}
          placeholder="e.g. x^2 + 1"
          autoFocus
        />
      </Field>
      <Field label="Preview">
        <div className="nvx-edit-preview nvx-katex-render" style={{ fontSize: '16px' }}>
          <span style={{ opacity: 0.5 }}>f(x) = </span>
          <span dangerouslySetInnerHTML={{ __html: previewHtml }} />
        </div>
      </Field>
      <div className="nvx-edit-row">
        <Field label="X Range">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <input
              type="range"
              min={0.5}
              max={20}
              step={0.5}
              value={(props.xRange as number) ?? 5}
              onChange={(e) => onChange('xRange', Number(e.target.value))}
              style={{ flex: 1 }}
            />
            <input
              type="number"
              className="nvx-edit-input nvx-edit-input--number nvx-no-spin"
              value={(props.xRange as number) ?? 5}
              onChange={(e) => onChange('xRange', Number(e.target.value))}
              min={0.5}
              max={20}
              step={0.5}
            />
          </div>
        </Field>
        <Field label="Y Range">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <input
              type="range"
              min={0.5}
              max={20}
              step={0.5}
              value={(props.yRange as number) ?? 5}
              onChange={(e) => onChange('yRange', Number(e.target.value))}
              style={{ flex: 1 }}
            />
            <input
              type="number"
              className="nvx-edit-input nvx-edit-input--number nvx-no-spin"
              value={(props.yRange as number) ?? 5}
              onChange={(e) => onChange('yRange', Number(e.target.value))}
              min={0.5}
              max={20}
              step={0.5}
            />
          </div>
        </Field>
      </div>
      <div className="nvx-edit-row">
        <Field label="X Offset">
          <input
            type="number"
            className="nvx-edit-input nvx-edit-input--number nvx-no-spin"
            value={(props.xOffset as number) ?? 0}
            onChange={(e) => onChange('xOffset', Number(e.target.value))}
            step={0.5}
          />
        </Field>
        <Field label="Y Offset">
          <input
            type="number"
            className="nvx-edit-input nvx-edit-input--number nvx-no-spin"
            value={(props.yOffset as number) ?? 0}
            onChange={(e) => onChange('yOffset', Number(e.target.value))}
            step={0.5}
          />
        </Field>
      </div>
      <div className="nvx-edit-row">
        <Field label="Show Grid">
          <label className="nvx-edit-checkbox">
            <input type="checkbox" checked={props.showGrid as boolean} onChange={(e) => onChange('showGrid', e.target.checked)} />
            <span>Grid Lines</span>
          </label>
        </Field>
        <Field label="Show Label">
          <label className="nvx-edit-checkbox">
            <input type="checkbox" checked={(props.showLabel as boolean) ?? false} onChange={(e) => onChange('showLabel', e.target.checked)} />
            <span>Equation Label</span>
          </label>
        </Field>
      </div>
    </div>
  )
}

// ── Table editor ───────────────────────────────────────────────────────

interface TableCellData { r: number; c: number; v: string; head?: boolean }

function TableEditor({ props, onChange }: EditorProps) {
  const rows = props.rows as number
  const cols = props.cols as number
  const cells: TableCellData[] = safeParseJson(props.cells as string, [])

  const getCell = (r: number, c: number) => cells.find(cell => cell.r === r && cell.c === c)

  const updateCell = (r: number, c: number, v: string) => {
    const next = cells.map(cell => cell.r === r && cell.c === c ? { ...cell, v } : cell)
    onChange('cells', JSON.stringify(next))
  }

  const addRow = () => {
    const newCells = [...cells]
    for (let c = 0; c < cols; c++) {
      newCells.push({ r: rows, c, v: '' })
    }
    onChange('rows', rows + 1)
    onChange('cells', JSON.stringify(newCells))
  }

  const addCol = () => {
    const newCells = [...cells]
    for (let r = 0; r < rows; r++) {
      newCells.push({ r, c: cols, v: '' })
    }
    onChange('cols', cols + 1)
    onChange('cells', JSON.stringify(newCells))
  }

  return (
    <div className="nvx-edit-fields">
      <div className="nvx-edit-table-grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {Array.from({ length: rows }, (_, r) =>
          Array.from({ length: cols }, (_, c) => (
            <input
              key={`${r}-${c}`}
              className="nvx-edit-table-cell"
              value={getCell(r, c)?.v ?? ''}
              onChange={(e) => updateCell(r, c, e.target.value)}
              placeholder={r === 0 ? `Col ${c + 1}` : ''}
              style={{ fontWeight: r === 0 ? 600 : 400 }}
            />
          ))
        )}
      </div>
      <div className="nvx-edit-row">
        <button className="nvx-edit-btn" onClick={addRow}>+ Row</button>
        <button className="nvx-edit-btn" onClick={addCol}>+ Column</button>
      </div>
      <div className="nvx-edit-row">
        <Field label="Border">
          <SelectInput value={props.borderStyle as string} onChange={(v) => onChange('borderStyle', v)}
            options={[['full', 'Full'], ['header-only', 'Header Only'], ['outer', 'Outer'], ['none', 'None']]} />
        </Field>
        <Field label="Font Size">
          <NumberInput value={props.fontSize as number} onChange={(v) => onChange('fontSize', v)} min={9} max={24} />
        </Field>
      </div>
    </div>
  )
}

// ── Chemical editor ────────────────────────────────────────────────────

function ChemicalEditor({ props, onChange }: EditorProps) {
  const previewRef = useRef<HTMLDivElement>(null)

  // Live SMILES → SVG preview
  useEffect(() => {
    const smiles = (props.smiles as string) || ''
    const el = previewRef.current
    if (!el || !smiles) {
      if (el) el.innerHTML = '<span style="color:var(--color-ctp-overlay0);font-size:12px">Enter SMILES to preview</span>'
      return
    }

    el.innerHTML = ''
    const svgEl = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svgEl.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    el.appendChild(svgEl)

    const drawer = new SmilesDrawer.SvgDrawer({ width: 280, height: 220, compactDrawing: true, padding: 15 })
    SmilesDrawer.parse(smiles, (tree: unknown) => {
      drawer.draw(tree, svgEl, 'light')
      svgEl.style.width = '100%'
      svgEl.style.height = '100%'
    }, () => {
      el.innerHTML = '<span style="color:var(--color-ctp-red);font-size:12px">Invalid SMILES string</span>'
    })
  }, [props.smiles])

  return (
    <div className="nvx-edit-fields">
      <Field label="SMILES">
        <input
          className="nvx-edit-input nvx-edit-input--mono"
          value={(props.smiles as string) || ''}
          onChange={(e) => onChange('smiles', e.target.value)}
          placeholder="e.g. C1=CC=CC=C1"
        />
      </Field>
      <Field label="Label">
        <input
          className="nvx-edit-input"
          value={(props.label as string) || ''}
          onChange={(e) => onChange('label', e.target.value)}
          placeholder="Compound name..."
        />
      </Field>
      <div style={{ marginTop: '8px', borderTop: '1px solid var(--color-ctp-surface0)', paddingTop: '8px' }}>
        <p style={{ fontSize: '12px', color: 'var(--color-ctp-subtext0)', margin: '0 0 8px' }}>
          Structure Preview
        </p>
        <div
          ref={previewRef}
          style={{
            width: '100%',
            height: '240px',
            border: '1px solid var(--color-ctp-surface1)',
            borderRadius: '6px',
            overflow: 'hidden',
            background: 'var(--color-ctp-base)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        />
        <p style={{ fontSize: '10px', color: 'var(--color-ctp-overlay0)', margin: '4px 0 0' }}>
          SMILES notation renders a 2D structural formula. Color &amp; size controlled via the style panel.
        </p>
      </div>
    </div>
  )
}

// ── Music editor ───────────────────────────────────────────────────────

function MusicEditor({ props, onChange }: EditorProps) {
  return (
    <div className="nvx-edit-fields">
      <Field label="ABC Notation">
        <textarea
          className="nvx-edit-textarea nvx-edit-textarea--code"
          value={(props.abc as string) || ''}
          onChange={(e) => onChange('abc', e.target.value)}
          rows={4}
          spellCheck={false}
          placeholder="e.g. CDEF GABc"
        />
      </Field>
      <div className="nvx-edit-row">
        <Field label="Clef">
          <SelectInput value={props.clef as string} onChange={(v) => onChange('clef', v)}
            options={[['treble', 'Treble'], ['bass', 'Bass'], ['alto', 'Alto']]} />
        </Field>
        <Field label="Key">
          <input className="nvx-edit-input" value={(props.key as string) || ''} onChange={(e) => onChange('key', e.target.value)} style={{ width: '60px' }} />
        </Field>
        <Field label="Time">
          <input className="nvx-edit-input" value={(props.time as string) || ''} onChange={(e) => onChange('time', e.target.value)} style={{ width: '60px' }} />
        </Field>
      </div>
    </div>
  )
}

// ── Diagram editor ─────────────────────────────────────────────────────

function DiagramEditor({ props, onChange }: EditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()

    if (file.type === 'image/svg+xml' || file.name.endsWith('.svg')) {
      reader.onload = () => onChange('svgData', reader.result as string)
      reader.readAsText(file)
    } else if (file.type.startsWith('image/')) {
      reader.onload = () => onChange('svgData', reader.result as string)
      reader.readAsDataURL(file)
    }

    e.target.value = ''
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onChange])

  return (
    <div className="nvx-edit-fields">
      <Field label="Diagram Image">
        <input
          ref={fileInputRef}
          type="file"
          accept=".svg,image/svg+xml,image/png,image/jpeg,image/webp"
          onChange={handleUpload}
          style={{ display: 'none' }}
        />
        <button className="nvx-edit-btn" onClick={() => fileInputRef.current?.click()}>
          Upload SVG or Image
        </button>
      </Field>
      {(props.svgData as string) && (
        <Field label="Preview">
          <div
            className="nvx-edit-preview"
            style={{ maxHeight: '200px', overflow: 'auto' }}
          >
            {(props.svgData as string).startsWith('data:') ? (
              <img src={props.svgData as string} alt="Diagram" style={{ maxWidth: '100%' }} />
            ) : (
              <div dangerouslySetInnerHTML={{ __html: props.svgData as string }} />
            )}
          </div>
        </Field>
      )}
      <Field label="Label">
        <input
          className="nvx-edit-input"
          value={(props.label as string) || ''}
          onChange={(e) => onChange('label', e.target.value)}
          placeholder="Optional label..."
        />
      </Field>
    </div>
  )
}

// ── Shared field components ────────────────────────────────────────────

type EditorProps = { props: Record<string, unknown>; onChange: (key: string, value: unknown) => void }

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="nvx-edit-field">
      <label className="nvx-edit-label">{label}</label>
      {children}
    </div>
  )
}

function NumberInput({ value, onChange, min, max }: { value: number; onChange: (v: number) => void; min?: number; max?: number }) {
  return (
    <input
      type="number"
      className="nvx-edit-input nvx-edit-input--number"
      value={value ?? 0}
      onChange={(e) => onChange(Number(e.target.value))}
      min={min}
      max={max}
    />
  )
}

function SelectInput({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <select className="nvx-edit-select" value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map(([val, label]) => (
        <option key={val} value={val}>{label}</option>
      ))}
    </select>
  )
}

// ── Helpers ─────────────────────────────────────────────────────────────

function safeParseJson<T>(json: string, fallback: T): T {
  try {
    return JSON.parse(json) as T
  } catch {
    return fallback
  }
}
