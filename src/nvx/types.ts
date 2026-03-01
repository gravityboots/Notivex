/**
 * Notivex .nvx Format — TypeScript Type Definitions
 * Matches the v1.0 specification from ast.md
 */

// ── Rich Text Span ─────────────────────────────────────────────────────

export interface RichSpan {
  t: string
  b?: boolean
  i?: boolean
  u?: boolean
  s?: boolean
  sup?: boolean
  sub?: boolean
  color?: string
  href?: string
  code?: boolean
  latex?: string
}

// ── Base Element Properties ────────────────────────────────────────────

export interface NvxBaseElement {
  id: string
  type: string
  x: number
  y: number
  w: number
  h: number
  rot?: number
  op?: number
  z?: number
  locked?: boolean
  groupIds?: string[]
  parentId?: string | null
  ver?: number
  bbox?: [number, number, number, number]
  srcBbox?: [number, number, number, number]
}

// ── Text Element ───────────────────────────────────────────────────────

export type TextRole = 'body' | 'heading' | 'caption' | 'footnote' | 'annotation' | 'title' | 'subtitle'
export type TextAlign = 'left' | 'center' | 'right' | 'justify'
export type VertAlign = 'top' | 'middle' | 'bottom'
export type FontFamily = 'serif' | 'sans' | 'mono' | 'hand'

export interface NvxTextElement extends NvxBaseElement {
  type: 'text'
  content: string
  richContent?: RichSpan[]
  textAlign?: TextAlign
  vertAlign?: VertAlign
  fontSize?: number
  fontFamily?: FontFamily
  fontWeight?: number
  lineHeight?: number
  color?: string
  bgColor?: string | null
  indent?: number
  role?: TextRole
  spatialCtx?: string | null
}

// ── Heading Element ────────────────────────────────────────────────────

export interface NvxHeadingElement extends NvxBaseElement {
  type: 'heading'
  content: string
  level: 1 | 2 | 3 | 4 | 5 | 6
  numbered?: boolean
  fontSize?: number
  fontFamily?: string
  color?: string
  underline?: boolean
}

// ── List Element ───────────────────────────────────────────────────────

export type ListType = 'unordered' | 'ordered' | 'checklist'
export type ListMarker = 'bullet' | 'dash' | 'arrow' | 'disc' | 'circle' | 'alpha' | 'roman' | 'decimal'

export interface ListItem {
  content: string
  richContent?: RichSpan[]
  level?: number
  checked?: boolean | null
}

export interface NvxListElement extends NvxBaseElement {
  type: 'list'
  listType: ListType
  marker?: ListMarker
  startNum?: number
  items: ListItem[]
  fontSize?: number
  fontFamily?: string
  color?: string
  lineHeight?: number
}

// ── Equation Element ───────────────────────────────────────────────────

export interface NvxEquationElement extends NvxBaseElement {
  type: 'equation'
  latex: string
  displayMode?: 'block' | 'inline'
  eqNum?: string | null
  semanticLabel?: string | null
  fallbackImage?: string | null
  color?: string
  fontSize?: number
}

// ── Shape Element ──────────────────────────────────────────────────────

export type ShapeType = 'rectangle' | 'ellipse' | 'triangle' | 'diamond' | 'parallelogram' | 'hexagon' | 'star' | 'polygon'
export type StrokeStyle = 'solid' | 'dashed' | 'dotted'
export type FillStyle = 'solid' | 'hatch' | 'cross-hatch' | 'dots'

export interface NvxShapeElement extends NvxBaseElement {
  type: 'shape'
  shape: ShapeType
  rx?: number
  points?: [number, number][]
  stroke?: string
  strokeW?: number
  strokeStyle?: StrokeStyle
  fill?: string
  fillStyle?: FillStyle
  dash?: number[]
}

// ── Line Element ───────────────────────────────────────────────────────

export type CurveType = 'sharp' | 'bezier' | 'spline' | 'step'
export type ArrowType = 'none' | 'triangle' | 'circle' | 'diamond' | 'bar'
export type AnchorType = 'top' | 'bottom' | 'left' | 'right' | 'center' | 'auto'

export interface NvxLineElement extends NvxBaseElement {
  type: 'line'
  points: [number, number][]
  curve?: CurveType
  stroke?: string
  strokeW?: number
  strokeStyle?: StrokeStyle
  startArrow?: ArrowType
  endArrow?: ArrowType
  startId?: string | null
  startAnchor?: AnchorType
  endId?: string | null
  endAnchor?: AnchorType
  label?: string | null
}

// ── Icon Element ───────────────────────────────────────────────────────

export type IconLib = 'circuit' | 'math' | 'chem' | 'legal' | 'music' | 'general' | 'custom'
export type FlipType = 'none' | 'h' | 'v' | 'both'

export interface NvxIconElement extends NvxBaseElement {
  type: 'icon'
  icon: string
  lib?: IconLib
  svg?: string | null
  color?: string
  flip?: FlipType
}

// ── Image Element ──────────────────────────────────────────────────────

export type ImageFit = 'contain' | 'cover' | 'fill' | 'none'

export interface NvxImageElement extends NvxBaseElement {
  type: 'image'
  asset: string
  alt?: string
  fit?: ImageFit
  crop?: [number, number, number, number] | null
  border?: { stroke: string; strokeW: number } | null
}

// ── Graph Element ──────────────────────────────────────────────────────

export type GraphType = '2d' | '3d' | 'polar' | 'parametric'

export interface AxisDef {
  label: string
  min: number
  max: number
  unit?: string | null
  ticks?: number
}

export interface GraphAnnotation {
  type: 'point' | 'vline' | 'hline' | 'region'
  x?: number
  y?: number
  x2?: number
  y2?: number
  label?: string
}

export interface GraphEquation {
  expr: string
  color?: string
  style?: 'solid' | 'dashed' | 'dotted'
  label?: string
}

export interface NvxGraphElement extends NvxBaseElement {
  type: 'graph'
  graphType: GraphType
  equations?: GraphEquation[]
  xAxis?: AxisDef
  yAxis?: AxisDef
  zAxis?: AxisDef | null
  grid?: boolean
  legend?: boolean
  annotations?: GraphAnnotation[]
  fallbackAsset?: string | null
  alt?: string
}

// ── Table Element ──────────────────────────────────────────────────────

export type BorderStyle = 'full' | 'header-only' | 'none' | 'outer'

export interface TableCell {
  r: number
  c: number
  v: string
  latex?: string
  head?: boolean
  rowSpan?: number
  colSpan?: number
  align?: TextAlign
}

export interface NvxTableElement extends NvxBaseElement {
  type: 'table'
  cols: number
  rows: number
  colWidths?: number[]
  cells: TableCell[]
  borderStyle?: BorderStyle
  fontSize?: number
  headerBg?: string | null
}

// ── Code Block Element ─────────────────────────────────────────────────

export interface NvxCodeBlockElement extends NvxBaseElement {
  type: 'code_block'
  code: string
  lang?: string | null
  lineNumbers?: boolean
  startLine?: number
  highlight?: number[]
  fontSize?: number
  theme?: 'light' | 'dark'
}

// ── Callout Element ────────────────────────────────────────────────────

export type CalloutType = 'definition' | 'theorem' | 'proof' | 'example' | 'note' | 'warning' | 'quote' | 'important' | 'custom'

export interface NvxCalloutElement extends NvxBaseElement {
  type: 'callout'
  calloutType?: CalloutType
  title?: string | null
  content: string
  richContent?: RichSpan[]
  borderColor?: string
  bgColor?: string
  borderStyle?: 'solid' | 'dashed' | 'double' | 'left-accent'
  icon?: string | null
  fontSize?: number
}

// ── Bracket Element ────────────────────────────────────────────────────

export interface NvxBracketElement extends NvxBaseElement {
  type: 'bracket'
  bracketType?: 'curly' | 'square' | 'round' | 'angle'
  side?: 'left' | 'right' | 'top' | 'bottom'
  targetIds?: string[]
  label?: string | null
  stroke?: string
  strokeW?: number
}

// ── Divider Element ────────────────────────────────────────────────────

export interface NvxDividerElement extends NvxBaseElement {
  type: 'divider'
  style?: 'solid' | 'dashed' | 'dotted' | 'double' | 'ornamental'
  stroke?: string
  strokeW?: number
}

// ── Page Header Element ────────────────────────────────────────────────

export interface NvxPageHeaderElement extends NvxBaseElement {
  type: 'page_header'
  title?: string | null
  subtitle?: string | null
  date?: string | null
  pageNum?: number | null
  align?: 'left' | 'center' | 'right'
}

// ── Annotation Element ─────────────────────────────────────────────────

export interface NvxAnnotationElement extends NvxBaseElement {
  type: 'annotation'
  label: string
  annotType?: 'dimension' | 'force' | 'angle' | 'label' | 'callout_ref' | 'note'
  targetId?: string | null
  leaderLine?: boolean
  leaderPoints?: [number, number][]
  unit?: string | null
  value?: number | null
  fontSize?: number
  color?: string
}

// ── Diagram Element ────────────────────────────────────────────────────

export type DiagramType = 'flowchart' | 'tree' | 'circuit' | 'network' | 'timeline' | 'org_chart' | 'state_machine' | 'freeform' | 'engineering'

export interface NvxDiagramElement extends NvxBaseElement {
  type: 'diagram'
  diagramType?: DiagramType
  childIds: string[]
  fallbackAsset?: string | null
  alt?: string
  semanticLabel?: string | null
  autoLayout?: 'dagre' | 'elk' | 'force' | 'none'
}

// ── Music Element (stub — not yet implemented) ─────────────────────────

export interface NvxMusicElement extends NvxBaseElement {
  type: 'music'
  notation?: 'musicxml' | 'abc' | 'lilypond' | 'image_only'
  data?: string | null
  abc?: string | null
  clef?: string
  key?: string
  time?: string
  measures?: number | null
  fallbackAsset?: string | null
  alt?: string
}

// ── Chemical Element (stub — not yet implemented) ──────────────────────

export interface NvxChemicalElement extends NvxBaseElement {
  type: 'chemical'
  chemType?: 'reaction' | 'structure' | 'mechanism' | 'orbital'
  smiles?: string | null
  latex?: string | null
  data?: string | null
  fallbackAsset?: string | null
  alt?: string
}

// ── Union of All Elements ──────────────────────────────────────────────

export type NvxElement =
  | NvxTextElement
  | NvxHeadingElement
  | NvxListElement
  | NvxEquationElement
  | NvxShapeElement
  | NvxLineElement
  | NvxIconElement
  | NvxImageElement
  | NvxGraphElement
  | NvxTableElement
  | NvxCodeBlockElement
  | NvxCalloutElement
  | NvxBracketElement
  | NvxDividerElement
  | NvxPageHeaderElement
  | NvxAnnotationElement
  | NvxDiagramElement
  | NvxMusicElement
  | NvxChemicalElement

// ── Asset Definition ───────────────────────────────────────────────────

export interface NvxAsset {
  mime: string
  size: number
  data: string
  ref?: string
}

// ── Layout ─────────────────────────────────────────────────────────────

export interface NvxGroup {
  ids: string[]
  rel: string
}

export interface NvxLayout {
  pageSize: [number, number]
  readingOrder: string[]
  groups?: NvxGroup[]
}

// ── Summary ────────────────────────────────────────────────────────────

export interface NvxSummary {
  layers: Record<string, Record<string, string>>
}

// ── Index ──────────────────────────────────────────────────────────────

export interface NvxHeadingIndex {
  id: string
  level: number
  text: string
}

export interface NvxIndex {
  terms: Record<string, string[]>
  headings: NvxHeadingIndex[]
}

// ── Source ──────────────────────────────────────────────────────────────

export interface NvxSource {
  type: 'scan' | 'digital' | 'import'
  origin?: string
  pages?: number
  scanRes?: [number, number]
  ts: number
}

// ── Meta ───────────────────────────────────────────────────────────────

export interface NvxMeta {
  title: string
  domains?: string[]
  confidence?: number
  lang?: string
  tags?: string[]
}

// ── Top-Level NVX File ─────────────────────────────────────────────────

/**
 * NVX File Format v2
 *
 * v1 stored only NVX custom elements. v2 adds a full tldraw snapshot
 * so ALL shapes on the canvas (including built-in draw, geo, arrow, line,
 * note, frame, image, etc.) are persisted. The file is gzipped JSON.
 *
 * Backward-compatible: files without `tldrawSnapshot` are loaded as v1,
 * importing only the `elements` array through the bridge.
 */
export interface NvxFile {
  /** Format version. 1 = legacy (elements only), 2 = full snapshot */
  nvx: number
  app: string
  source?: NvxSource
  meta: NvxMeta
  assets: Record<string, NvxAsset>
  /** NVX custom elements (for NVX-typed shapes — text, equation, etc.) */
  elements: NvxElement[]
  layout: NvxLayout
  summary?: NvxSummary
  index?: NvxIndex

  // ── v2 additions ──────────────────────────────────────────────────

  /** Full tldraw editor store snapshot — captures ALL shapes, bindings, assets, pages */
  tldrawSnapshot?: unknown

  /** Viewport state at time of save */
  viewport?: {
    x: number
    y: number
    zoom: number
  }

  /** Document-level settings */
  document?: {
    /** tldraw theme: 'light' | 'dark' */
    theme?: string
    /** Grid visible */
    gridMode?: boolean
    /** Page dimensions in px (A4 default) */
    pageWidth?: number
    pageHeight?: number
  }
}
