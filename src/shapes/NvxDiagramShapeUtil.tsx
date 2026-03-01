/**
 * NvxDiagramShapeUtil — SVG/image diagram display
 * Stores and displays SVG data or image data URLs.
 * Upload via the NvxEditOverlay.
 */

import {
  BaseBoxShapeUtil,
  HTMLContainer,
  T,
  type TLBaseShape,
  type TLResizeInfo,
  resizeBox,
} from 'tldraw'

// ── Shape type ─────────────────────────────────────────────────────────

type NvxDiagramShapeProps = {
  w: number
  h: number
  svgData: string   // SVG markup or data: URL
  label: string
  color: string
  bgColor: string
}

export type NvxDiagramShape = TLBaseShape<'nvx-diagram', NvxDiagramShapeProps>

// ── ShapeUtil ──────────────────────────────────────────────────────────

export class NvxDiagramShapeUtil extends BaseBoxShapeUtil<NvxDiagramShape> {
  static override type = 'nvx-diagram' as const

  static override props = {
    w: T.number,
    h: T.number,
    svgData: T.string,
    label: T.string,
    color: T.string,
    bgColor: T.string,
  }

  override getDefaultProps(): NvxDiagramShapeProps {
    return {
      w: 300,
      h: 240,
      svgData: '',
      label: '',
      color: 'var(--color-ctp-text)',
      bgColor: 'transparent',
    }
  }

  override canEdit() {
    return true
  }

  override component(shape: NvxDiagramShape) {
    const { svgData, label, color, bgColor } = shape.props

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
          backgroundColor: bgColor === 'transparent' ? undefined : bgColor,
          overflow: 'hidden',
        }}
      >
        {svgData ? (
          <div
            style={{
              flex: 1,
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}
          >
            {svgData.startsWith('data:') ? (
              <img
                src={svgData}
                alt={label || 'Diagram'}
                style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
              />
            ) : (
              <div
                style={{ maxWidth: '100%', maxHeight: '100%' }}
                dangerouslySetInnerHTML={{ __html: svgData }}
              />
            )}
          </div>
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
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
            <span>Double-click to upload SVG or image</span>
          </div>
        )}
        {label && (
          <div
            style={{
              width: '100%',
              textAlign: 'center',
              padding: '4px 8px',
              fontSize: '11px',
              color,
              opacity: 0.7,
              borderTop: svgData ? '1px solid var(--color-ctp-surface0)' : undefined,
            }}
          >
            {label}
          </div>
        )}
      </HTMLContainer>
    )
  }

  override indicator(shape: NvxDiagramShape) {
    return <rect width={shape.props.w} height={shape.props.h} rx={4} ry={4} />
  }

  override onResize(shape: NvxDiagramShape, info: TLResizeInfo<NvxDiagramShape>) {
    return resizeBox(shape, info)
  }
}
