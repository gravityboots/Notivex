/**
 * NvxChemicalShapeUtil — Chemical structure diagram
 * Renders SMILES strings as 2D structural formulas via smiles-drawer.
 * Supports tldraw color & size style panel. Editing via NvxEditOverlay.
 */

import { useEffect, useRef, useState } from 'react'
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
import SmilesDrawer from 'smiles-drawer'

// ── Scale map for size style ───────────────────────────────────────────

const CHEM_SCALES: Record<TLDefaultSizeStyle, number> = {
  s: 0.7,
  m: 1.0,
  l: 1.4,
  xl: 1.8,
}

// ── Shape type ─────────────────────────────────────────────────────────

type NvxChemicalShapeProps = {
  w: number
  h: number
  smiles: string
  label: string
  color: TLDefaultColorStyle
  size: TLDefaultSizeStyle
}

export type NvxChemicalShape = TLBaseShape<'nvx-chemical', NvxChemicalShapeProps>

// ── ShapeUtil ──────────────────────────────────────────────────────────

export class NvxChemicalShapeUtil extends BaseBoxShapeUtil<NvxChemicalShape> {
  static override type = 'nvx-chemical' as const

  static override props = {
    w: T.number,
    h: T.number,
    smiles: T.string,
    label: T.string,
    color: DefaultColorStyle,
    size: DefaultSizeStyle,
  }

  override getDefaultProps(): NvxChemicalShapeProps {
    return {
      w: 260,
      h: 220,
      smiles: 'C1=CC=CC=C1',
      label: 'Benzene',
      color: 'black',
      size: 'm',
    }
  }

  override canEdit() {
    return true
  }

  override component(shape: NvxChemicalShape) {
    return <ChemicalComponent shape={shape} />
  }

  override indicator(shape: NvxChemicalShape) {
    return <rect width={shape.props.w} height={shape.props.h} rx={4} ry={4} />
  }

  override onResize(shape: NvxChemicalShape, info: TLResizeInfo<NvxChemicalShape>) {
    return resizeBox(shape, info)
  }
}

// ── Chemical component ─────────────────────────────────────────────────

function ChemicalComponent({ shape }: { shape: NvxChemicalShape }) {
  const { smiles, label, color, size } = shape.props
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const theme = useDefaultColorTheme()
  const containerRef = useRef<HTMLDivElement>(null)
  const [error, setError] = useState<string | null>(null)

  const cssColor = theme[color]?.solid ?? theme.black.solid
  const scale = CHEM_SCALES[size] ?? 1.0

  useEffect(() => {
    if (!containerRef.current || !smiles) return

    setError(null)
    const el = containerRef.current
    // Clear previous render
    el.innerHTML = ''

    // Create SVG target element
    const svgEl = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svgEl.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    el.appendChild(svgEl)

    const drawer = new SmilesDrawer.SvgDrawer({
      width: Math.round(200 * scale),
      height: Math.round(200 * scale),
      bondThickness: 1.2 * scale,
      bondLength: 15 * scale,
      shortBondLength: 0.85,
      bondSpacing: 5.1 * scale,
      atomVisualization: 'default',
      fontSizeLarge: 6 * scale,
      fontSizeSmall: 4 * scale,
      padding: 20,
      compactDrawing: true,
      themes: {
        custom: {
          C: cssColor,
          O: '#e74c3c',
          N: '#3498db',
          S: '#f1c40f',
          P: '#e67e22',
          F: '#2ecc71',
          CL: '#2ecc71',
          BR: '#e67e22',
          I: '#9b59b6',
          H: cssColor,
          BACKGROUND: 'transparent',
          BONDS: cssColor,
        },
      },
    })

    SmilesDrawer.parse(smiles, (tree: unknown) => {
      drawer.draw(tree, svgEl, 'custom')
      // Style the SVG to fill the container
      svgEl.style.width = '100%'
      svgEl.style.height = '100%'
      svgEl.style.display = 'block'
    }, () => {
      setError('Invalid SMILES')
    })
  }, [smiles, cssColor, scale])

  return (
    <HTMLContainer
      id={shape.id}
      style={{
        width: '100%',
        height: '100%',
        pointerEvents: 'all',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {smiles ? (
        <div
          ref={containerRef}
          style={{
            flex: 1,
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        />
      ) : (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '8px',
            color: 'var(--color-ctp-overlay0)',
            fontSize: '13px',
            userSelect: 'none',
          }}
        >
          <svg width="48" height="48" viewBox="0 0 100 100" fill="none">
            <polygon
              points="50,10 90,30 90,70 50,90 10,70 10,30"
              stroke="currentColor"
              strokeWidth={2}
              fill="none"
            />
            <circle cx={50} cy={50} r={20} stroke="currentColor" strokeWidth={1.5} strokeDasharray="4 3" fill="none" />
          </svg>
          <span>Double-click to add SMILES</span>
        </div>
      )}
      {error && (
        <div style={{ fontSize: '11px', color: theme.red.solid, padding: '2px 8px' }}>
          {error}
        </div>
      )}
      {label && (
        <div
          style={{
            width: '100%',
            textAlign: 'center',
            padding: '4px 8px',
            fontSize: '11px',
            color: cssColor,
            opacity: 0.7,
            fontFamily: 'var(--font-mono)',
          }}
        >
          {label}
        </div>
      )}
    </HTMLContainer>
  )
}
