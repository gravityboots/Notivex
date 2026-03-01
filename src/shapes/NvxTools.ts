/**
 * NVX Custom Tools — StateNode tools for placing custom shapes on the canvas.
 * Content / geo tools create a shape on click; line & arrow redirect to tldraw built-ins.
 */

import { StateNode, createShapeId } from 'tldraw'

// ── Click-to-place tool ────────────────────────────────────────────────

function createNvxTool(toolId: string, shapeType: string, defaultProps?: Record<string, unknown>) {
  return class extends StateNode {
    static override id = toolId
    override shapeType = shapeType

    override onPointerDown() {
      const id = createShapeId()
      this.editor.createShape({
        id,
        type: shapeType,
        x: this.editor.inputs.currentPagePoint.x,
        y: this.editor.inputs.currentPagePoint.y,
        props: defaultProps,
      })
      this.editor.setCurrentTool('select')
      this.editor.setSelectedShapes([id])
    }
  }
}

// ── Redirect tool (delegates to a tldraw built-in tool) ────────────────

function createRedirectTool(toolId: string, builtinToolId: string) {
  return class extends StateNode {
    static override id = toolId

    override onEnter() {
      this.editor.setCurrentTool(builtinToolId)
    }
  }
}

// ── Content tools ──────────────────────────────────────────────────────

export const NvxTextTool = createNvxTool('nvx-text', 'nvx-text')
export const NvxEquationTool = createNvxTool('nvx-equation', 'nvx-equation')
export const NvxCodeBlockTool = createNvxTool('nvx-codeblock', 'nvx-codeblock')
export const NvxGraphTool = createNvxTool('nvx-graph', 'nvx-graph')
export const NvxTableTool = createNvxTool('nvx-table', 'nvx-table')

// ── Geo tools (create tldraw's built-in 'geo' shapes) ─────────────────

export const NvxRectangleTool = createNvxTool('nvx-rectangle', 'geo', { geo: 'rectangle', w: 200, h: 200 })
export const NvxEllipseTool = createNvxTool('nvx-ellipse', 'geo', { geo: 'ellipse', w: 200, h: 200 })
export const NvxCloudTool = createNvxTool('nvx-cloud', 'geo', { geo: 'cloud', w: 200, h: 200 })

// ── Drawing tools (redirect to tldraw built-ins) ───────────────────────

export const NvxLineTool = createRedirectTool('nvx-line', 'line')
export const NvxArrowTool = createRedirectTool('nvx-arrow', 'arrow')

// ── Compound / advanced tools ──────────────────────────────────────────

export const NvxChemicalTool = createNvxTool('nvx-chemical', 'nvx-chemical')
export const NvxMusicTool = createNvxTool('nvx-music', 'nvx-music')
export const NvxDiagramTool = createNvxTool('nvx-diagram', 'nvx-diagram')

// ── Aggregated array ───────────────────────────────────────────────────

export const nvxTools = [
  // content
  NvxTextTool,
  NvxEquationTool,
  NvxCodeBlockTool,
  NvxGraphTool,
  NvxTableTool,
  // geo
  NvxRectangleTool,
  NvxEllipseTool,
  NvxCloudTool,
  // drawing (redirects)
  NvxLineTool,
  NvxArrowTool,
  // compound
  NvxChemicalTool,
  NvxMusicTool,
  NvxDiagramTool,
]
