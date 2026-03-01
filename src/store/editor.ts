/**
 * Editor store — manages the currently loaded NVX file + app mode
 */

import { create } from 'zustand'
import type { NvxFile } from '@/nvx/types'
import { createEmptyNvxFile } from '@/nvx/serializer'
import type { Editor } from 'tldraw'

type AppMode = 'edit' | 'view'

interface EditorState {
  file: NvxFile
  filename: string
  isDirty: boolean
  mode: AppMode
  tldrawEditor: Editor | null
  setFile: (file: NvxFile, filename?: string) => void
  setDirty: (dirty: boolean) => void
  updateMeta: (meta: Partial<NvxFile['meta']>) => void
  setMode: (mode: AppMode) => void
  toggleMode: () => void
  setTldrawEditor: (editor: Editor) => void
}

export const useEditorStore = create<EditorState>()((set) => ({
  file: createEmptyNvxFile(),
  filename: 'Untitled.nvx',
  isDirty: false,
  mode: 'edit' as AppMode,
  tldrawEditor: null,
  setFile: (file, filename) =>
    set({
      file,
      filename: filename ?? 'Untitled.nvx',
      isDirty: false,
    }),
  setDirty: (isDirty) => set({ isDirty }),
  updateMeta: (meta) =>
    set((state) => ({
      file: {
        ...state.file,
        meta: { ...state.file.meta, ...meta },
      },
      isDirty: true,
    })),
  setMode: (mode) => set({ mode }),
  toggleMode: () => set((s) => ({ mode: s.mode === 'edit' ? 'view' : 'edit' })),
  setTldrawEditor: (editor) => set({ tldrawEditor: editor }),
}))
