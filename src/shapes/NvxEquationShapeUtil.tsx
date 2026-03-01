/**
 * NvxEquationShapeUtil — LaTeX math equation block
 * Renders equations using KaTeX for publication-quality math typesetting.
 * Supports tldraw color & size style panel. Editing via NvxEditOverlay.
 */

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
import katex from 'katex'
import 'katex/dist/katex.min.css'

// ── Font size map for equation size style ──────────────────────────────

const EQ_FONT_SIZES: Record<TLDefaultSizeStyle, number> = {
  s: 18,
  m: 24,
  l: 36,
  xl: 44,
}

// ── Shape type ─────────────────────────────────────────────────────────

type NvxEquationShapeProps = {
  w: number
  h: number
  latex: string
  displayMode: string // 'inline' | 'display'
  color: TLDefaultColorStyle
  size: TLDefaultSizeStyle
}

export type NvxEquationShape = TLBaseShape<'nvx-equation', NvxEquationShapeProps>

// ── ShapeUtil ──────────────────────────────────────────────────────────

export class NvxEquationShapeUtil extends BaseBoxShapeUtil<NvxEquationShape> {
  static override type = 'nvx-equation' as const

  static override props = {
    w: T.number,
    h: T.number,
    latex: T.string,
    displayMode: T.string,
    color: DefaultColorStyle,
    size: DefaultSizeStyle,
  }

  override getDefaultProps(): NvxEquationShapeProps {
    return {
      w: 360,
      h: 80,
      latex: 'E = mc^2',
      displayMode: 'display',
      color: 'black',
      size: 'm',
    }
  }

  override canEdit() {
    return true
  }

  override component(shape: NvxEquationShape) {
    const { latex, displayMode, color, size } = shape.props
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const theme = useDefaultColorTheme()

    const fontSize = EQ_FONT_SIZES[size] ?? 24
    const cssColor = theme[color]?.solid ?? theme.black.solid

    let html: string
    try {
      html = katex.renderToString(latex || '', {
        displayMode: displayMode !== 'inline',
        throwOnError: false,
        errorColor: theme.red.solid,
        trust: true,
      })
    } catch {
      html = `<span style="color:${theme.red.solid}">Invalid LaTeX</span>`
    }

    return (
      <HTMLContainer
        id={shape.id}
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '8px 12px',
          overflow: 'hidden',
          pointerEvents: 'all',
          color: cssColor,
        }}
      >
        <div
          className="nvx-katex-render"
          style={{ fontSize: `${fontSize}px`, lineHeight: 1.4 }}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </HTMLContainer>
    )
  }

  override indicator(shape: NvxEquationShape) {
    return (
      <rect
        width={shape.props.w}
        height={shape.props.h}
        rx={4}
        ry={4}
      />
    )
  }

  override onResize(shape: NvxEquationShape, info: TLResizeInfo<NvxEquationShape>) {
    return resizeBox(shape, info)
  }
}
