/**
 * Shape utils barrel — register all NVX custom shapes here.
 */

export { NvxTextShapeUtil } from './NvxTextShapeUtil'
export { NvxEquationShapeUtil } from './NvxEquationShapeUtil'
export { NvxCodeBlockShapeUtil } from './NvxCodeBlockShapeUtil'
export { NvxGraphShapeUtil } from './NvxGraphShapeUtil'
export { NvxTableShapeUtil } from './NvxTableShapeUtil'
export { NvxChemicalShapeUtil } from './NvxChemicalShapeUtil'
export { NvxMusicShapeUtil } from './NvxMusicShapeUtil'
export { NvxDiagramShapeUtil } from './NvxDiagramShapeUtil'

import { NvxTextShapeUtil } from './NvxTextShapeUtil'
import { NvxEquationShapeUtil } from './NvxEquationShapeUtil'
import { NvxCodeBlockShapeUtil } from './NvxCodeBlockShapeUtil'
import { NvxGraphShapeUtil } from './NvxGraphShapeUtil'
import { NvxTableShapeUtil } from './NvxTableShapeUtil'
import { NvxChemicalShapeUtil } from './NvxChemicalShapeUtil'
import { NvxMusicShapeUtil } from './NvxMusicShapeUtil'
import { NvxDiagramShapeUtil } from './NvxDiagramShapeUtil'

/** All custom shape utils to register with tldraw */
export const nvxShapeUtils = [
  NvxTextShapeUtil,
  NvxEquationShapeUtil,
  NvxCodeBlockShapeUtil,
  NvxGraphShapeUtil,
  NvxTableShapeUtil,
  NvxChemicalShapeUtil,
  NvxMusicShapeUtil,
  NvxDiagramShapeUtil,
]

export { nvxTools } from './NvxTools'
