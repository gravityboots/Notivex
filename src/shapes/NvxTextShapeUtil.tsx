/**
 * NvxTextShapeUtil — Rich text block with markdown rendering
 * Supports **bold**, *italic*, `code`, # headings, - lists.
 * Styling (color, size) via tldraw style panel.
 * Editing via NvxEditOverlay (double-click).
 */

import type { CSSProperties, ReactNode } from 'react'
import {
  BaseBoxShapeUtil,
  DefaultColorStyle,
  DefaultSizeStyle,
  HTMLContainer,
  T,
  type TLBaseShape,
  type TLDefaultColorStyle,
  type TLDefaultSizeStyle,
  type TLResizeInfo,
  resizeBox,
  useDefaultColorTheme,
} from 'tldraw'

// ── Font size map ──────────────────────────────────────────────────────

const TEXT_FONT_SIZES: Record<TLDefaultSizeStyle, number> = {
  s: 12,
  m: 14,
  l: 18,
  xl: 24,
}

// ── Shape type ─────────────────────────────────────────────────────────

type NvxTextShapeProps = {
  w: number
  h: number
  content: string
  textAlign: string
  vertAlign: string
  fontFamily: string
  fontWeight: number
  lineHeight: number
  color: TLDefaultColorStyle
  size: TLDefaultSizeStyle
  bgColor: string
  indent: number
}

export type NvxTextShape = TLBaseShape<'nvx-text', NvxTextShapeProps>

// ── ShapeUtil ──────────────────────────────────────────────────────────

export class NvxTextShapeUtil extends BaseBoxShapeUtil<NvxTextShape> {
  static override type = 'nvx-text' as const

  static override props = {
    w: T.number,
    h: T.number,
    content: T.string,
    textAlign: T.string,
    vertAlign: T.string,
    fontFamily: T.string,
    fontWeight: T.number,
    lineHeight: T.number,
    color: DefaultColorStyle,
    size: DefaultSizeStyle,
    bgColor: T.string,
    indent: T.number,
  }

  override getDefaultProps(): NvxTextShapeProps {
    return {
      w: 320,
      h: 80,
      content: '',
      textAlign: 'left',
      vertAlign: 'top',
      fontFamily: 'sans',
      fontWeight: 400,
      lineHeight: 1.5,
      color: 'black',
      size: 'm',
      bgColor: 'transparent',
      indent: 0,
    }
  }

  override canEdit() {
    return true
  }

  override component(shape: NvxTextShape) {
    const { content, textAlign, vertAlign, fontFamily, fontWeight, lineHeight, color, size, bgColor, indent } = shape.props
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const theme = useDefaultColorTheme()
    const fontFamilyCSS = mapFontFamily(fontFamily)
    const fontSize = TEXT_FONT_SIZES[size] ?? 14
    const cssColor = theme[color]?.solid ?? theme.black.solid

    return (
      <HTMLContainer
        id={shape.id}
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: vertAlign === 'middle' ? 'center' : vertAlign === 'bottom' ? 'flex-end' : 'flex-start',
          padding: '6px 8px',
          backgroundColor: bgColor === 'transparent' ? undefined : bgColor,
          overflow: 'hidden',
          pointerEvents: 'all',
        }}
      >
        <div
          style={{
            width: '100%',
            outline: 'none',
            textAlign: textAlign as CSSProperties['textAlign'],
            fontSize: `${fontSize}px`,
            fontFamily: fontFamilyCSS,
            fontWeight,
            lineHeight,
            color: cssColor,
            paddingLeft: `${indent}px`,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
          }}
        >
          {content ? renderMarkdown(content) : '\u00A0'}
        </div>
      </HTMLContainer>
    )
  }

  override indicator(shape: NvxTextShape) {
    return (
      <rect
        width={shape.props.w}
        height={shape.props.h}
        rx={4}
        ry={4}
      />
    )
  }

  override onResize(shape: NvxTextShape, info: TLResizeInfo<NvxTextShape>) {
    return resizeBox(shape, info)
  }
}

// ── Simple markdown renderer ───────────────────────────────────────────

function renderMarkdown(text: string): ReactNode[] {
  const lines = text.split('\n')
  const elements: ReactNode[] = []

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]

    // Heading lines
    const headingMatch = line.match(/^(#{1,6})\s+(.*)/)
    if (headingMatch) {
      const level = headingMatch[1].length
      const sizes: Record<number, string> = { 1: '2em', 2: '1.5em', 3: '1.25em', 4: '1.1em', 5: '1em', 6: '0.9em' }
      elements.push(
        <div key={i} style={{ fontSize: sizes[level] || '1em', fontWeight: 700, margin: '0.3em 0' }}>
          {renderInline(headingMatch[2])}
        </div>
      )
      continue
    }

    // Unordered list
    if (line.match(/^\s*[-*]\s+/)) {
      const content = line.replace(/^\s*[-*]\s+/, '')
      const indent = (line.match(/^(\s*)/)?.[1]?.length ?? 0) * 8
      elements.push(
        <div key={i} style={{ paddingLeft: `${indent + 16}px`, position: 'relative' }}>
          <span style={{ position: 'absolute', left: `${indent}px` }}>•</span>
          {renderInline(content)}
        </div>
      )
      continue
    }

    // Ordered list
    const olMatch = line.match(/^\s*(\d+)[.)]\s+(.*)/)
    if (olMatch) {
      const indent = (line.match(/^(\s*)/)?.[1]?.length ?? 0) * 8
      elements.push(
        <div key={i} style={{ paddingLeft: `${indent + 20}px`, position: 'relative' }}>
          <span style={{ position: 'absolute', left: `${indent}px` }}>{olMatch[1]}.</span>
          {renderInline(olMatch[2])}
        </div>
      )
      continue
    }

    // Regular line
    elements.push(
      <div key={i}>
        {line.trim() === '' ? <br /> : renderInline(line)}
      </div>
    )
  }

  return elements
}

function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = []
  // Match **bold**, *italic*, `code`
  const regex = /(\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`)/g
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = regex.exec(text)) !== null) {
    // Text before match
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index))
    }

    if (match[2]) {
      // **bold**
      nodes.push(<strong key={match.index}>{match[2]}</strong>)
    } else if (match[3]) {
      // *italic*
      nodes.push(<em key={match.index}>{match[3]}</em>)
    } else if (match[4]) {
      // `code`
      nodes.push(
        <code
          key={match.index}
          style={{
            fontFamily: 'var(--font-mono)',
            backgroundColor: 'var(--color-ctp-surface0)',
            padding: '1px 4px',
            borderRadius: '3px',
            fontSize: '0.9em',
          }}
        >
          {match[4]}
        </code>
      )
    }
    lastIndex = regex.lastIndex
  }

  // Remaining text
  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex))
  }

  return nodes.length > 0 ? nodes : [text]
}

// ── Helpers ────────────────────────────────────────────────────────────

function mapFontFamily(family: string): string {
  switch (family) {
    case 'sans': return 'var(--font-body)'
    case 'serif': return "'Noto Serif', serif"
    case 'mono': return 'var(--font-mono)'
    case 'hand': return "'Caveat', cursive"
    default: return 'var(--font-body)'
  }
}
