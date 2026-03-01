/**
 * NVX ↔ tldraw Bridge
 *
 * Converts NVX elements to tldraw shapes for importing onto the canvas,
 * and extracts tldraw shapes back to NVX elements for saving.
 */

import { createShapeId, type Editor, type TLShapePartial } from 'tldraw'
import type {
  NvxElement,
  NvxTextElement,
  NvxEquationElement,
  NvxCodeBlockElement,
  NvxGraphElement,
  NvxChemicalElement,
  NvxTableElement,
  NvxMusicElement,
  NvxDiagramElement,
} from './types'

// ── NVX → tldraw shapes ───────────────────────────────────────────────

/**
 * Convert an array of NVX elements into tldraw shape partials
 * that can be created on the canvas.
 * Only handles element types that have corresponding ShapeUtils.
 */
export function nvxElementsToShapes(elements: NvxElement[]): TLShapePartial[] {
  const shapes: TLShapePartial[] = []

  for (const el of elements) {
    const shape = convertElement(el)
    if (shape) shapes.push(shape)
  }

  return shapes
}

function convertElement(el: NvxElement): TLShapePartial | null {
  switch (el.type) {
    case 'text':
      return textToShape(el)
    case 'equation':
      return equationToShape(el)
    case 'code_block':
      return codeBlockToShape(el)
    case 'graph':
      return graphToShape(el)
    case 'chemical':
      return chemicalToShape(el as NvxChemicalElement)
    case 'table':
      return tableToShape(el as NvxTableElement)
    case 'music':
      return musicToShape(el as NvxMusicElement)
    case 'diagram':
      return diagramToShape(el as NvxDiagramElement)
    default:
      // Unsupported element types are silently skipped
      console.warn(`[nvx-bridge] Skipping unsupported element type: ${el.type}`)
      return null
  }
}

function chemicalToShape(el: NvxChemicalElement): TLShapePartial {
  return {
    id: createShapeId(el.id),
    type: 'nvx-chemical',
    x: el.x ?? 50,
    y: el.y ?? 50,
    props: {
      w: el.w ?? 260,
      h: el.h ?? 220,
      smiles: el.smiles ?? '',
      label: el.alt ?? '',
      color: toTldrawColor(undefined),
      size: 'm',
    },
  }
}

function tableToShape(el: NvxTableElement): TLShapePartial {
  return {
    id: createShapeId(el.id),
    type: 'nvx-table',
    x: el.x ?? 50,
    y: el.y ?? 50,
    props: {
      w: el.w ?? 400,
      h: el.h ?? 200,
      rows: el.rows ?? 3,
      cols: el.cols ?? 3,
      data: JSON.stringify(el.cells ?? []),
      color: 'black',
      size: fontSizeToSizeStyle(el.fontSize),
    },
  }
}

function musicToShape(el: NvxMusicElement): TLShapePartial {
  return {
    id: createShapeId(el.id),
    type: 'nvx-music',
    x: el.x ?? 50,
    y: el.y ?? 50,
    props: {
      w: el.w ?? 500,
      h: el.h ?? 200,
      abc: el.abc ?? el.data ?? '',
      clef: el.clef ?? 'treble',
      key: el.key ?? 'C',
      time: el.time ?? '4/4',
      color: 'black',
      size: 'm',
    },
  }
}

function diagramToShape(el: NvxDiagramElement): TLShapePartial {
  return {
    id: createShapeId(el.id),
    type: 'nvx-diagram',
    x: el.x ?? 50,
    y: el.y ?? 50,
    props: {
      w: el.w ?? 300,
      h: el.h ?? 240,
      svgData: el.fallbackAsset ?? '',
      label: el.alt ?? '',
      color: 'var(--color-ctp-text)',
      bgColor: 'transparent',
    },
  }
}

function textToShape(el: NvxTextElement): TLShapePartial {
  return {
    id: createShapeId(el.id),
    type: 'nvx-text',
    x: el.x ?? 50,
    y: el.y ?? 50,
    props: {
      w: el.w ?? 320,
      h: el.h ?? 80,
      content: el.content ?? '',
      textAlign: el.textAlign ?? 'left',
      vertAlign: el.vertAlign ?? 'top',
      fontFamily: el.fontFamily ?? 'sans',
      fontWeight: el.fontWeight ?? 400,
      lineHeight: el.lineHeight ?? 1.5,
      color: toTldrawColor(el.color),
      size: fontSizeToSizeStyle(el.fontSize),
      bgColor: el.bgColor ?? 'transparent',
      indent: el.indent ?? 0,
    },
  }
}

/** Map an old fontSize number to the closest tldraw size style */
function fontSizeToSizeStyle(fs: number | undefined): string {
  if (!fs || fs <= 20) return 's'
  if (fs <= 30) return 'm'
  if (fs <= 40) return 'l'
  return 'xl'
}

/** Map a CSS / arbitrary color string to a tldraw color name (best-effort) */
function toTldrawColor(c: string | undefined): string {
  if (!c) return 'black'
  const lc = c.toLowerCase()
  const map: Record<string, string> = {
    red: 'red', blue: 'blue', green: 'green', orange: 'orange',
    yellow: 'yellow', violet: 'violet', grey: 'grey', white: 'white',
    black: 'black', purple: 'violet', gray: 'grey',
  }
  for (const [k, v] of Object.entries(map)) {
    if (lc.includes(k)) return v
  }
  return 'black'
}

function equationToShape(el: NvxEquationElement): TLShapePartial {
  return {
    id: createShapeId(el.id),
    type: 'nvx-equation',
    x: el.x ?? 50,
    y: el.y ?? 50,
    props: {
      w: el.w ?? 360,
      h: el.h ?? 80,
      latex: el.latex ?? '',
      displayMode: el.displayMode === 'inline' ? 'inline' : 'display',
      color: toTldrawColor(el.color),
      size: fontSizeToSizeStyle(el.fontSize),
    },
  }
}

function codeBlockToShape(el: NvxCodeBlockElement): TLShapePartial {
  return {
    id: createShapeId(el.id),
    type: 'nvx-codeblock',
    x: el.x ?? 50,
    y: el.y ?? 50,
    props: {
      w: el.w ?? 480,
      h: el.h ?? 200,
      code: el.code ?? '',
      language: el.lang ?? 'javascript',
      showLineNumbers: el.lineNumbers ?? true,
      caption: '',
      color: 'var(--color-ctp-text)',
      bgColor: 'var(--color-ctp-mantle)',
      fontSize: el.fontSize ?? 13,
    },
  }
}

function graphToShape(el: NvxGraphElement): TLShapePartial {
  // Merge equations into a single LaTeX expression (first equation)
  const latex = el.equations?.[0]?.expr ?? 'x^2'
  const plotColor = el.equations?.[0]?.color ?? 'var(--color-ctp-blue)'

  // Convert old min/max model → range/offset model
  const xMin = el.xAxis?.min ?? -5
  const xMax = el.xAxis?.max ?? 5
  const yMin = el.yAxis?.min ?? -5
  const yMax = el.yAxis?.max ?? 5

  return {
    id: createShapeId(el.id),
    type: 'nvx-graph',
    x: el.x ?? 50,
    y: el.y ?? 50,
    props: {
      w: el.w ?? 400,
      h: el.h ?? 320,
      latex,
      xRange: (xMax - xMin) / 2,
      yRange: (yMax - yMin) / 2,
      xOffset: (xMax + xMin) / 2,
      yOffset: (yMax + yMin) / 2,
      color: plotColor,
      showGrid: el.grid ?? true,
      showLabel: false,
    },
  }
}

// ── tldraw shapes → NVX elements ──────────────────────────────────────

/**
 * Extract NVX-typed shapes from the tldraw canvas and convert them
 * back to NVX elements for serialization.
 */
export function shapesToNvxElements(editor: Editor): NvxElement[] {
  const allShapes = editor.getCurrentPageShapes()
  const elements: NvxElement[] = []

  for (const shape of allShapes) {
    const el = convertShape(shape)
    if (el) elements.push(el)
  }

  return elements
}

function convertShape(shape: any): NvxElement | null {
  const type = shape.type as string
  const props = shape.props ?? {}
  // Strip the 'shape:' prefix from the id
  const id = (shape.id as string).replace(/^shape:/, '')

  const base = {
    id,
    x: Math.round(shape.x ?? 0),
    y: Math.round(shape.y ?? 0),
    w: Math.round(props.w ?? 100),
    h: Math.round(props.h ?? 100),
    rot: shape.rotation ?? 0,
  }

  switch (type) {
    case 'nvx-text': {
      const sizeToFontSize: Record<string, number> = { s: 12, m: 14, l: 18, xl: 24 }
      return {
        ...base,
        type: 'text' as const,
        content: props.content ?? '',
        textAlign: props.textAlign ?? 'left',
        vertAlign: props.vertAlign ?? 'top',
        fontSize: sizeToFontSize[props.size as string] ?? 14,
        fontFamily: props.fontFamily ?? 'sans',
        fontWeight: props.fontWeight ?? 400,
        lineHeight: props.lineHeight ?? 1.5,
        color: props.color ?? 'black',
        bgColor: props.bgColor === 'transparent' ? null : props.bgColor,
        indent: props.indent ?? 0,
      } satisfies NvxTextElement
    }

    case 'nvx-equation': {
      // Map tldraw size style back to fontSize for NVX format
      const sizeToFontSize: Record<string, number> = { s: 18, m: 24, l: 36, xl: 44 }
      return {
        ...base,
        type: 'equation' as const,
        latex: props.latex ?? '',
        displayMode: props.displayMode ?? 'display',
        color: props.color ?? 'black',
        fontSize: sizeToFontSize[props.size as string] ?? 22,
      } satisfies NvxEquationElement
    }

    case 'nvx-codeblock':
      return {
        ...base,
        type: 'code_block' as const,
        code: props.code ?? '',
        lang: props.language ?? 'javascript',
        lineNumbers: props.showLineNumbers ?? true,
        fontSize: props.fontSize ?? 13,
      } satisfies NvxCodeBlockElement

    case 'nvx-graph': {
      // Convert range/offset back to min/max for NVX format
      const xR = (props.xRange as number) ?? 5
      const yR = (props.yRange as number) ?? 5
      const xO = (props.xOffset as number) ?? 0
      const yO = (props.yOffset as number) ?? 0
      return {
        ...base,
        type: 'graph' as const,
        graphType: '2d' as const,
        equations: [{ expr: props.latex ?? 'x^2', color: props.color }],
        xAxis: { label: 'x', min: xO - xR, max: xO + xR },
        yAxis: { label: 'y', min: yO - yR, max: yO + yR },
        grid: props.showGrid ?? true,
      } satisfies NvxGraphElement
    }

    case 'nvx-chemical': {
      return {
        ...base,
        type: 'chemical' as const,
        smiles: props.smiles ?? '',
        alt: props.label ?? '',
      } satisfies NvxChemicalElement
    }

    case 'nvx-table': {
      let cells: unknown[] = []
      try { cells = JSON.parse(props.data ?? '[]') } catch { /* ignore */ }
      return {
        ...base,
        type: 'table' as const,
        rows: props.rows ?? 3,
        cols: props.cols ?? 3,
        cells: cells as NvxTableElement['cells'],
        fontSize: ({ s: 12, m: 14, l: 18, xl: 24 } as Record<string, number>)[props.size as string] ?? 14,
      } satisfies NvxTableElement
    }

    case 'nvx-music': {
      return {
        ...base,
        type: 'music' as const,
        abc: props.abc ?? '',
        clef: props.clef ?? 'treble',
        key: props.key ?? 'C',
        time: props.time ?? '4/4',
      } satisfies NvxMusicElement
    }

    case 'nvx-diagram': {
      return {
        ...base,
        type: 'diagram' as const,
        diagramType: 'freeform' as const,
        childIds: [],
        fallbackAsset: props.svgData ?? '',
        alt: props.label ?? '',
      } satisfies NvxDiagramElement
    }

    default:
      // Non-NVX shapes (tldraw builtins) — handled separately by snapshot
      return null
  }
}

// ── Import helper ──────────────────────────────────────────────────────

/**
 * Import NVX elements onto the tldraw canvas.
 * Optionally clears existing shapes first.
 */
export function importNvxToCanvas(
  editor: Editor,
  elements: NvxElement[],
  clearFirst = true,
): void {
  const shapes = nvxElementsToShapes(elements)

  if (shapes.length === 0) {
    console.warn('[nvx-bridge] No importable shapes found in NVX elements')
    return
  }

  if (clearFirst) {
    // Delete all existing shapes on the current page
    const existing = editor.getCurrentPageShapeIds()
    if (existing.size > 0) {
      editor.deleteShapes([...existing])
    }
  }

  editor.createShapes(shapes)

  // Zoom to fit the imported content
  requestAnimationFrame(() => {
    editor.zoomToFit({ animation: { duration: 300 } })
  })
}
