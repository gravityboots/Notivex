/**
 * NvxTableShapeUtil — Grid table with editable cells
 * Default 2×3 table. Cells display text, editing happens in the overlay.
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

// ── Font size map ──────────────────────────────────────────────────────

const TABLE_FONT_SIZES: Record<TLDefaultSizeStyle, number> = {
  s: 11,
  m: 13,
  l: 16,
  xl: 20,
}

// ── Shape type ─────────────────────────────────────────────────────────

interface TableCellData {
  r: number
  c: number
  v: string
  head?: boolean
}

type NvxTableShapeProps = {
  w: number
  h: number
  cols: number
  rows: number
  cells: string          // JSON TableCellData[]
  borderStyle: string    // 'full' | 'header-only' | 'none' | 'outer'
  headerBg: string
  color: TLDefaultColorStyle
  size: TLDefaultSizeStyle
  bgColor: string
}

export type NvxTableShape = TLBaseShape<'nvx-table', NvxTableShapeProps>

// ── Default cell grid ──────────────────────────────────────────────────

function defaultCells(rows: number, cols: number): TableCellData[] {
  const cells: TableCellData[] = []
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      cells.push({ r, c, v: '', head: r === 0 })
    }
  }
  return cells
}

// ── ShapeUtil ──────────────────────────────────────────────────────────

export class NvxTableShapeUtil extends BaseBoxShapeUtil<NvxTableShape> {
  static override type = 'nvx-table' as const

  static override props = {
    w: T.number,
    h: T.number,
    cols: T.number,
    rows: T.number,
    cells: T.string,
    borderStyle: T.string,
    headerBg: T.string,
    color: DefaultColorStyle,
    size: DefaultSizeStyle,
    bgColor: T.string,
  }

  override getDefaultProps(): NvxTableShapeProps {
    return {
      w: 400,
      h: 160,
      cols: 3,
      rows: 2,
      cells: JSON.stringify(defaultCells(2, 3)),
      borderStyle: 'full',
      headerBg: 'var(--color-ctp-surface0)',
      color: 'black',
      size: 'm',
      bgColor: 'var(--color-ctp-base)',
    }
  }

  override canEdit() {
    return true // opens overlay editor
  }

  override component(shape: NvxTableShape) {
    return <TableComponent shape={shape} />
  }

  override indicator(shape: NvxTableShape) {
    return <rect width={shape.props.w} height={shape.props.h} rx={2} ry={2} />
  }

  override onResize(shape: NvxTableShape, info: TLResizeInfo<NvxTableShape>) {
    return resizeBox(shape, info)
  }
}

// ── Table component ────────────────────────────────────────────────────

function TableComponent({ shape }: { shape: NvxTableShape }) {
  const { cols, rows, cells: cellsJson, borderStyle, headerBg, color, size, bgColor } = shape.props
  const theme = useDefaultColorTheme()
  const fontSize = TABLE_FONT_SIZES[size] ?? 13
  const cssColor = theme[color]?.solid ?? theme.black.solid

  const cells = safeParseCells(cellsJson)

  const showBorder = borderStyle !== 'none'
  const borderColor = 'var(--color-ctp-surface1)'

  return (
    <HTMLContainer
      id={shape.id}
      style={{
        width: '100%',
        height: '100%',
        pointerEvents: 'all',
        backgroundColor: bgColor,
        overflow: 'hidden',
        border: showBorder ? `1px solid ${borderColor}` : undefined,
        borderRadius: '2px',
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gridTemplateRows: `repeat(${rows}, 1fr)`,
          width: '100%',
          height: '100%',
        }}
      >
        {cells.map((cell, i) => {
          const isHeader = cell.head || cell.r === 0
          return (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '4px 8px',
                fontSize: `${fontSize}px`,
                fontFamily: 'var(--font-body)',
                fontWeight: isHeader ? 600 : 400,
                color: cssColor,
                backgroundColor: isHeader ? headerBg : undefined,
                borderRight: borderStyle === 'full' && cell.c < cols - 1 ? `1px solid ${borderColor}` : undefined,
                borderBottom: (borderStyle === 'full' || (borderStyle === 'header-only' && cell.r === 0)) && cell.r < rows - 1 ? `1px solid ${borderColor}` : undefined,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {cell.v || '\u00A0'}
            </div>
          )
        })}
      </div>
    </HTMLContainer>
  )
}

// ── Helpers ─────────────────────────────────────────────────────────────

function safeParseCells(json: string): TableCellData[] {
  try {
    const p = JSON.parse(json)
    return Array.isArray(p) ? p : defaultCells(2, 3)
  } catch {
    return defaultCells(2, 3)
  }
}
