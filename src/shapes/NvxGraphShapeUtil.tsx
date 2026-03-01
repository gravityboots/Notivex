/**
 * NvxGraphShapeUtil — Editable math graph using mafs.js
 * Renders a function plot. Editing via NvxEditOverlay (double-click).
 * Transparent background. Uses range + offset model for viewport.
 */

import { useCallback } from 'react'
import {
  BaseBoxShapeUtil,
  HTMLContainer,
  T,
  type TLBaseShape,
  type TLResizeInfo,
  resizeBox,
} from 'tldraw'
import { Mafs, Coordinates, Plot } from 'mafs'
import 'mafs/core.css'
import katex from 'katex'
import 'katex/dist/katex.min.css'

// ── Shape type ─────────────────────────────────────────────────────────

type NvxGraphShapeProps = {
  w: number
  h: number
  latex: string       // LaTeX expression like "x^2 + 1"
  xRange: number      // half-width of x axis (0.5–20)
  yRange: number      // half-height of y axis (0.5–20)
  xOffset: number     // pan offset x
  yOffset: number     // pan offset y
  color: string
  showGrid: boolean
  showLabel: boolean
}

export type NvxGraphShape = TLBaseShape<'nvx-graph', NvxGraphShapeProps>

// ── ShapeUtil ──────────────────────────────────────────────────────────

export class NvxGraphShapeUtil extends BaseBoxShapeUtil<NvxGraphShape> {
  static override type = 'nvx-graph' as const

  static override props = {
    w: T.number,
    h: T.number,
    latex: T.string,
    xRange: T.number,
    yRange: T.number,
    xOffset: T.number,
    yOffset: T.number,
    color: T.string,
    showGrid: T.boolean,
    showLabel: T.boolean,
  }

  override getDefaultProps(): NvxGraphShapeProps {
    return {
      w: 400,
      h: 320,
      latex: 'x^2',
      xRange: 5,
      yRange: 5,
      xOffset: 0,
      yOffset: 0,
      color: 'var(--color-ctp-blue)',
      showGrid: true,
      showLabel: false,
    }
  }

  override canEdit() {
    return true
  }

  override component(shape: NvxGraphShape) {
    return <GraphComponent shape={shape} />
  }

  override indicator(shape: NvxGraphShape) {
    return (
      <rect
        width={shape.props.w}
        height={shape.props.h}
        rx={6}
        ry={6}
      />
    )
  }

  override onResize(shape: NvxGraphShape, info: TLResizeInfo<NvxGraphShape>) {
    return resizeBox(shape, info)
  }
}

// ── Graph component ────────────────────────────────────────────────────

function GraphComponent({ shape }: { shape: NvxGraphShape }) {
  const { w, h, latex, xRange, yRange, xOffset, yOffset, showGrid, showLabel } = shape.props

  const xMin = xOffset - xRange
  const xMax = xOffset + xRange
  const yMin = yOffset - yRange
  const yMax = yOffset + yRange

  const plotFn = useCallback(
    (x: number) => {
      try {
        return evalLatexExpr(latex, x)
      } catch {
        return 0
      }
    },
    [latex],
  )

  const labelHeight = showLabel ? 28 : 0

  return (
    <HTMLContainer
      id={shape.id}
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      <div className="nvx-mafs-wrapper" style={{ flex: 1, minHeight: 0, pointerEvents: 'none' }}>
        <Mafs
          width={w}
          height={h - labelHeight}
          viewBox={{ x: [xMin, xMax], y: [yMin, yMax] }}
          preserveAspectRatio={false}
          pan={false}
        >
          {showGrid && <Coordinates.Cartesian />}
          <Plot.OfX y={plotFn} color="var(--color-ctp-blue)" />
        </Mafs>
      </div>

      {showLabel && (
        <div
          className="nvx-katex-render"
          style={{
            padding: '4px 10px',
            fontSize: '13px',
            color: 'var(--color-ctp-subtext0)',
            textAlign: 'center',
          }}
          dangerouslySetInnerHTML={{
            __html: `𝑓(𝑥) = ${katex.renderToString(latex, { displayMode: false, throwOnError: false })}`,
          }}
        />
      )}
    </HTMLContainer>
  )
}

// ── Simple LaTeX → JS evaluator ────────────────────────────────────────

function evalLatexExpr(latex: string, x: number): number {
  let expr = latex
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '(($1)/($2))')
    .replace(/\\sqrt\{([^}]+)\}/g, 'Math.sqrt($1)')
    .replace(/\\sin\b/g, 'Math.sin')
    .replace(/\\cos\b/g, 'Math.cos')
    .replace(/\\tan\b/g, 'Math.tan')
    .replace(/\\ln\b/g, 'Math.log')
    .replace(/\\log\b/g, 'Math.log10')
    .replace(/\\abs\{([^}]+)\}/g, 'Math.abs($1)')
    .replace(/\\pi/g, 'Math.PI')
    .replace(/\\e\b/g, 'Math.E')
    .replace(/\^/g, '**')
    .replace(/\\left\(/g, '(')
    .replace(/\\right\)/g, ')')
    .replace(/\\left\[/g, '[')
    .replace(/\\right\]/g, ']')
    .replace(/\\cdot/g, '*')
    .replace(/\\times/g, '*')
    .replace(/(\d)([a-zA-Z(])/g, '$1*$2')
    .replace(/\)(\()/g, ')*(')
    .replace(/\)([a-zA-Z])/g, ')*$1')

  // eslint-disable-next-line no-new-func
  const fn = new Function('x', `"use strict"; return (${expr})`)
  const result = fn(x)
  return typeof result === 'number' && isFinite(result) ? result : NaN
}
