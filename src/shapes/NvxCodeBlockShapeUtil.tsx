/**
 * NvxCodeBlockShapeUtil — Syntax-highlighted code block
 * Uses a read-only CodeMirror EditorView for syntax highlighting on the canvas.
 * Editing via NvxEditOverlay (double-click).
 */

import { useEffect, useRef } from 'react'
import {
  BaseBoxShapeUtil,
  HTMLContainer,
  T,
  type TLBaseShape,
  type TLResizeInfo,
  resizeBox,
} from 'tldraw'
import { EditorView, lineNumbers, highlightSpecialChars } from '@codemirror/view'
import { EditorState, type Extension } from '@codemirror/state'
import { syntaxHighlighting, defaultHighlightStyle } from '@codemirror/language'
import { javascript } from '@codemirror/lang-javascript'
import { python } from '@codemirror/lang-python'
import { cpp } from '@codemirror/lang-cpp'
import { css } from '@codemirror/lang-css'
import { html } from '@codemirror/lang-html'
import { java } from '@codemirror/lang-java'
import { json } from '@codemirror/lang-json'
import type { LanguageSupport } from '@codemirror/language'

// ── Shape type ─────────────────────────────────────────────────────────

type NvxCodeBlockShapeProps = {
  w: number
  h: number
  code: string
  language: string
  showLineNumbers: boolean
  caption: string
  color: string
  bgColor: string
  fontSize: number
}

export type NvxCodeBlockShape = TLBaseShape<'nvx-codeblock', NvxCodeBlockShapeProps>

// ── Language resolution ────────────────────────────────────────────────

function getLangExtension(lang: string): LanguageSupport | undefined {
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

/** Read-only CodeMirror theme for the canvas display */
const canvasTheme = EditorView.theme({
  '&': { background: 'transparent', fontSize: '13px' },
  '.cm-content': { fontFamily: 'JetBrains Mono, Fira Code, monospace', caretColor: 'transparent', padding: '8px 0' },
  '.cm-gutters': { background: 'transparent', borderRight: '1px solid var(--color-ctp-surface0)', color: 'var(--color-ctp-overlay0)', fontSize: '11px' },
  '.cm-cursor': { display: 'none' },
  '.cm-activeLine': { background: 'transparent' },
  '.cm-activeLineGutter': { background: 'transparent' },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': { overflow: 'auto' },
})

/** Highlighted code view rendered with a read-only CodeMirror */
function HighlightedCode({ code, language, showLineNumbers: showLn, fontSize }: {
  code: string; language: string; showLineNumbers: boolean; fontSize: number
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<EditorView | null>(null)

  useEffect(() => {
    if (!containerRef.current) return
    viewRef.current?.destroy()

    const exts: Extension[] = [
      EditorState.readOnly.of(true),
      EditorView.editable.of(false),
      highlightSpecialChars(),
      syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
      canvasTheme,
      EditorView.theme({ '&': { fontSize: `${fontSize}px` } }),
    ]
    if (showLn) exts.push(lineNumbers())
    const langExt = getLangExtension(language)
    if (langExt) exts.push(langExt)

    viewRef.current = new EditorView({
      state: EditorState.create({ doc: code, extensions: exts }),
      parent: containerRef.current,
    })

    return () => { viewRef.current?.destroy(); viewRef.current = null }
  }, [code, language, showLn, fontSize])

  return <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
}

// ── ShapeUtil ──────────────────────────────────────────────────────────

export class NvxCodeBlockShapeUtil extends BaseBoxShapeUtil<NvxCodeBlockShape> {
  static override type = 'nvx-codeblock' as const

  static override props = {
    w: T.number,
    h: T.number,
    code: T.string,
    language: T.string,
    showLineNumbers: T.boolean,
    caption: T.string,
    color: T.string,
    bgColor: T.string,
    fontSize: T.number,
  }

  override getDefaultProps(): NvxCodeBlockShapeProps {
    return {
      w: 480,
      h: 200,
      code: '',
      language: 'javascript',
      showLineNumbers: true,
      caption: '',
      color: 'var(--color-ctp-text)',
      bgColor: 'transparent',
      fontSize: 13,
    }
  }

  override canEdit() {
    return true
  }

  override canScroll() {
    return true
  }

  override component(shape: NvxCodeBlockShape) {
    const { code, language, showLineNumbers, fontSize } = shape.props

    return (
      <HTMLContainer
        id={shape.id}
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          pointerEvents: 'all',
        }}
      >
        <HighlightedCode code={code || '\u00A0'} language={language} showLineNumbers={showLineNumbers} fontSize={fontSize} />
      </HTMLContainer>
    )
  }

  override indicator(shape: NvxCodeBlockShape) {
    return (
      <rect
        width={shape.props.w}
        height={shape.props.h}
        rx={6}
        ry={6}
      />
    )
  }

  override onResize(shape: NvxCodeBlockShape, info: TLResizeInfo<NvxCodeBlockShape>) {
    return resizeBox(shape, info)
  }
}
