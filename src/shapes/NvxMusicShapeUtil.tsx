/**
 * NvxMusicShapeUtil — Music notation placeholder
 * Renders a simple staff with notes or ABC notation preview.
 * Full editing via overlay (future: abc.js or VexFlow).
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

// ── Shape type ─────────────────────────────────────────────────────────

type NvxMusicShapeProps = {
  w: number
  h: number
  abc: string          // ABC notation string
  clef: string         // 'treble' | 'bass' | 'alto'
  key: string          // Key signature e.g. 'C' 'G' 'Dm'
  time: string         // Time signature e.g. '4/4' '3/4'
  color: TLDefaultColorStyle
  size: TLDefaultSizeStyle
  bgColor: string
}

export type NvxMusicShape = TLBaseShape<'nvx-music', NvxMusicShapeProps>

// ── ShapeUtil ──────────────────────────────────────────────────────────

export class NvxMusicShapeUtil extends BaseBoxShapeUtil<NvxMusicShape> {
  static override type = 'nvx-music' as const

  static override props = {
    w: T.number,
    h: T.number,
    abc: T.string,
    clef: T.string,
    key: T.string,
    time: T.string,
    color: DefaultColorStyle,
    size: DefaultSizeStyle,
    bgColor: T.string,
  }

  override getDefaultProps(): NvxMusicShapeProps {
    return {
      w: 360,
      h: 100,
      abc: 'CDEF GABc',
      clef: 'treble',
      key: 'C',
      time: '4/4',
      color: 'black',
      size: 'm',
      bgColor: 'transparent',
    }
  }

  override canEdit() {
    return true
  }

  override component(shape: NvxMusicShape) {
    return <MusicComponent shape={shape} />
  }

  override indicator(shape: NvxMusicShape) {
    return <rect width={shape.props.w} height={shape.props.h} rx={4} ry={4} />
  }

  override onResize(shape: NvxMusicShape, info: TLResizeInfo<NvxMusicShape>) {
    return resizeBox(shape, info)
  }
}

// ── Music component ────────────────────────────────────────────────────

function MusicComponent({ shape }: { shape: NvxMusicShape }) {
  const { w, h, abc, clef, key: keySig, time, color, bgColor } = shape.props
  const theme = useDefaultColorTheme()
  const cssColor = theme[color]?.solid ?? theme.black.solid

  // Render 5-line staff + placeholder notes
  const staffY = h / 2 - 16
  const lineSpacing = 8
  const staffLines = Array.from({ length: 5 }, (_, i) => staffY + i * lineSpacing)

  return (
    <HTMLContainer
      id={shape.id}
      style={{
        width: '100%',
        height: '100%',
        pointerEvents: 'all',
        backgroundColor: bgColor === 'transparent' ? undefined : bgColor,
        overflow: 'hidden',
      }}
    >
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        {/* Staff lines */}
        {staffLines.map((y, i) => (
          <line
            key={`staff-${i}`}
            x1={10} y1={y} x2={w - 10} y2={y}
            stroke={cssColor}
            strokeWidth={0.8}
          />
        ))}

        {/* Clef indicator */}
        <text
          x={18} y={staffY + lineSpacing * 3}
          fill={cssColor}
          fontSize={28}
          fontFamily="serif"
        >
          {clef === 'bass' ? '𝄢' : clef === 'alto' ? '𝄡' : '𝄞'}
        </text>

        {/* Time signature */}
        <text
          x={45} y={staffY + lineSpacing * 1.8}
          fill={cssColor}
          fontSize={12}
          fontFamily="var(--font-mono)"
          fontWeight={700}
        >
          {time.split('/')[0]}
        </text>
        <text
          x={45} y={staffY + lineSpacing * 3.5}
          fill={cssColor}
          fontSize={12}
          fontFamily="var(--font-mono)"
          fontWeight={700}
        >
          {time.split('/')[1] || '4'}
        </text>

        {/* Key signature label */}
        <text
          x={62} y={staffY + lineSpacing * 2.5}
          fill={cssColor}
          fontSize={10}
          fontFamily="var(--font-body)"
          opacity={0.6}
        >
          {keySig}
        </text>

        {/* Render simple note placeholders from ABC */}
        {renderAbcNotes(abc, cssColor, 80, staffY, lineSpacing, w - 100)}
      </svg>
    </HTMLContainer>
  )
}

// ── Simple ABC → note heads ────────────────────────────────────────────

function renderAbcNotes(abc: string, color: string, startX: number, staffY: number, spacing: number, availWidth: number) {
  const noteChars = abc.replace(/[^A-Ga-g]/g, '')
  if (!noteChars) return null

  const noteMap: Record<string, number> = {
    'C': 5, 'D': 4.5, 'E': 4, 'F': 3.5, 'G': 3, 'A': 2.5, 'B': 2,
    'c': 1.5, 'd': 1, 'e': 0.5, 'f': 0, 'g': -0.5, 'a': -1, 'b': -1.5,
  }

  const gap = Math.min(availWidth / noteChars.length, 30)

  return noteChars.split('').map((ch, i) => {
    const pos = noteMap[ch] ?? 2.5
    const cy = staffY + pos * spacing
    const cx = startX + i * gap

    return (
      <g key={`note-${i}`}>
        <ellipse cx={cx} cy={cy} rx={4.5} ry={3.5} fill={color} transform={`rotate(-15, ${cx}, ${cy})`} />
        <line x1={cx + 4} y1={cy} x2={cx + 4} y2={cy - 24} stroke={color} strokeWidth={1.2} />
      </g>
    )
  })
}
