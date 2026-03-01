/**
 * NVX File Serializer — gzip JSON read/write
 * Handles both gzipped .nvx files and plain JSON for development.
 *
 * v2 format stores the full tldraw store snapshot alongside NVX elements,
 * so ALL shapes (including built-in draw, geo, arrow, line, etc.) persist.
 */

import pako from 'pako'
import type { NvxFile, NvxElement } from './types'
import { getSnapshot, loadSnapshot, type Editor } from 'tldraw'
import { shapesToNvxElements, importNvxToCanvas } from './bridge'

// ── Compress / Decompress ──────────────────────────────────────────────

export function compressNvx(file: NvxFile): Uint8Array {
  const json = JSON.stringify(file)
  const encoded = new TextEncoder().encode(json)
  return pako.gzip(encoded)
}

export function decompressNvx(data: Uint8Array): NvxFile {
  // Check for gzip magic bytes (0x1f 0x8b)
  if (data.length >= 2 && data[0] === 0x1f && data[1] === 0x8b) {
    const decompressed = pako.ungzip(data)
    const json = new TextDecoder().decode(decompressed)
    return JSON.parse(json) as NvxFile
  }

  // Not gzipped — try plain JSON
  const json = new TextDecoder().decode(data)
  return JSON.parse(json) as NvxFile
}

// ── File I/O helpers ───────────────────────────────────────────────────

export async function loadNvxFromFile(file: File): Promise<NvxFile> {
  const buffer = await file.arrayBuffer()
  const data = new Uint8Array(buffer)

  if (data.length === 0) {
    throw new Error('File is empty')
  }

  const nvxFile = decompressNvx(data)

  // Basic validation
  if (!nvxFile || typeof nvxFile !== 'object') {
    throw new Error('Invalid NVX file: not a valid JSON object')
  }
  if (!nvxFile.nvx && !nvxFile.elements) {
    throw new Error('Invalid NVX file: missing required fields (nvx version or elements)')
  }

  return nvxFile
}

export function downloadNvx(nvxFile: NvxFile, filename: string = 'notes.nvx'): void {
  const compressed = compressNvx(nvxFile)
  // Use slice() to get a clean ArrayBuffer (avoids SharedArrayBuffer issues)
  const blob = new Blob([compressed.slice()], { type: 'application/gzip' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename.endsWith('.nvx') ? filename : `${filename}.nvx`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

// ── Save: capture full editor state → NvxFile ─────────────────────────

/**
 * Build a complete NvxFile v2 from the current tldraw editor state.
 * Captures:
 *  - Full tldraw store snapshot (ALL shapes, bindings, assets, pages)
 *  - NVX custom elements extracted via bridge (for interop / human-readable)
 *  - Viewport position & zoom
 *  - Document settings (theme, grid, page size)
 */
export function buildNvxFileFromEditor(
  editor: Editor,
  existingFile: NvxFile,
  pageWidth = 794,
  pageHeight = 1123,
): NvxFile {
  // Full tldraw store snapshot — captures everything
  const snapshot = getSnapshot(editor.store)

  // Also extract NVX-typed elements for interop
  const elements = shapesToNvxElements(editor)

  // Capture viewport
  const camera = editor.getCamera()
  const viewport = {
    x: camera.x,
    y: camera.y,
    zoom: camera.z,
  }

  // Theme
  const isDark = editor.user.getIsDarkMode()

  return {
    nvx: 2,
    app: 'notivex',
    source: {
      ...existingFile.source,
      type: existingFile.source?.type ?? 'digital',
      ts: Date.now(),
    },
    meta: existingFile.meta ?? { title: 'Untitled' },
    assets: existingFile.assets ?? {},
    elements,
    layout: existingFile.layout ?? {
      pageSize: [pageWidth, pageHeight],
      readingOrder: [],
    },
    tldrawSnapshot: snapshot,
    viewport,
    document: {
      theme: isDark ? 'dark' : 'light',
      gridMode: false,
      pageWidth,
      pageHeight,
    },
  }
}

// ── Load: restore editor state from NvxFile ────────────────────────────

/**
 * Load an NvxFile into the tldraw editor.
 * v2 files: restore full tldraw snapshot (all shapes preserved).
 * v1 files: fall back to bridge-based import (only NVX elements).
 */
export function loadNvxFileIntoEditor(
  editor: Editor,
  nvxFile: NvxFile,
): void {
  if (nvxFile.nvx >= 2 && nvxFile.tldrawSnapshot) {
    // v2: restore full tldraw snapshot
    try {
      loadSnapshot(editor.store, nvxFile.tldrawSnapshot as Parameters<typeof loadSnapshot>[1])
    } catch (err) {
      console.warn('[nvx] Failed to load tldraw snapshot, falling back to element import:', err)
      fallbackElementImport(editor, nvxFile)
      return
    }

    // Restore viewport if saved
    if (nvxFile.viewport) {
      requestAnimationFrame(() => {
        editor.setCamera({
          x: nvxFile.viewport!.x,
          y: nvxFile.viewport!.y,
          z: nvxFile.viewport!.zoom,
        })
      })
    }
  } else {
    // v1: bridge-based import
    fallbackElementImport(editor, nvxFile)
  }
}

function fallbackElementImport(editor: Editor, nvxFile: NvxFile): void {
  if (nvxFile.elements?.length > 0) {
    importNvxToCanvas(editor, nvxFile.elements, true)
  }
}

// ── Default / Empty file ───────────────────────────────────────────────

export function createEmptyNvxFile(title: string = 'Untitled'): NvxFile {
  return {
    nvx: 2,
    app: 'notivex',
    source: {
      type: 'digital',
      ts: Date.now(),
    },
    meta: {
      title,
      lang: 'en',
      tags: [],
    },
    assets: {},
    elements: [],
    layout: {
      pageSize: [595, 842], // A4 in pt
      readingOrder: [],
    },
  }
}

// ── Defaults for element types ─────────────────────────────────────────

const HEADING_FONT_SIZES: Record<number, number> = {
  1: 24,
  2: 20,
  3: 16,
  4: 14,
  5: 12,
  6: 11,
}

export function getHeadingFontSize(level: number): number {
  return HEADING_FONT_SIZES[level] ?? 12
}

export function applyElementDefaults(el: Partial<NvxElement> & { type: string }): NvxElement {
  const base = {
    rot: 0,
    op: 100,
    z: 0,
    locked: false,
    groupIds: [],
    parentId: null,
    ver: 1,
  }

  return { ...base, ...el } as NvxElement
}
