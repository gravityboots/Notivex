/**
 * NvxToolbar — Top toolbar for NVX renderer
 *
 * Layout: "Notivex" logo (left) │ filename (center) │ mode + file + theme (right)
 */

import { useCallback, useRef, type ChangeEvent, type ReactNode } from 'react'
import { Sun, Moon, Monitor, FileUp, Download, Eye, Pencil } from 'lucide-react'
import { useThemeStore, type ThemeFlavor } from '@/store/theme'
import { useEditorStore } from '@/store/editor'
import { loadNvxFromFile, downloadNvx, buildNvxFileFromEditor, loadNvxFileIntoEditor } from '@/nvx/serializer'

const THEME_ICONS: Record<ThemeFlavor, ReactNode> = {
  latte: <Sun size={18} />,
  mocha: <Moon size={18} />,
  'mocha-oled': <Monitor size={18} />,
}

const THEME_LABELS: Record<ThemeFlavor, string> = {
  latte: 'Latte (Light)',
  mocha: 'Mocha (Dark)',
  'mocha-oled': 'OLED Dark',
}

export function NvxToolbar() {
  const { flavor, cycleFlavor } = useThemeStore()
  const { file, filename, isDirty, setFile, mode, toggleMode } = useEditorStore()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleOpen = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  const handleFileChange = useCallback(
    async (e: ChangeEvent<HTMLInputElement>) => {
      const selected = e.target.files?.[0]
      if (!selected) return

      try {
        const nvxFile = await loadNvxFromFile(selected)
        setFile(nvxFile, selected.name)

        const editor = useEditorStore.getState().tldrawEditor
        if (editor) {
          loadNvxFileIntoEditor(editor, nvxFile)
        }
      } catch (err) {
        console.error('Failed to load .nvx file:', err)
        alert('Failed to load file. Check console for details.')
      }

      e.target.value = ''
    },
    [setFile],
  )

  const handleSave = useCallback(() => {
    try {
      const editor = useEditorStore.getState().tldrawEditor
      let fileToSave = file

      if (editor) {
        fileToSave = buildNvxFileFromEditor(editor, file)
        setFile(fileToSave, filename)
      }

      downloadNvx(fileToSave, filename)
    } catch (err) {
      console.error('Failed to save .nvx file:', err)
    }
  }, [file, filename, setFile])

  const isViewMode = mode === 'view'

  return (
    <header className="nvx-toolbar">
      {/* Left: Notivex logo */}
      <div className="nvx-toolbar__logo">
        Notivex
      </div>

      {/* Center: filename */}
      <div className="nvx-toolbar__title">
        {filename.replace(/\.(nvx|json)$/, '')}
      </div>

      {/* Right: mode toggle + file ops + theme */}
      <div className="nvx-toolbar__group">
        <button
          className={`nvx-mode-toggle ${isViewMode ? 'nvx-mode-toggle--view' : 'nvx-mode-toggle--edit'}`}
          onClick={toggleMode}
          title={isViewMode ? 'Switch to Edit mode' : 'Switch to View mode'}
          type="button"
        >
          {isViewMode ? <Eye size={16} /> : <Pencil size={16} />}
          <span>{isViewMode ? 'View' : 'Edit'}</span>
        </button>

        {!isViewMode && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept=".nvx,.json"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
            <ToolbarButton onClick={handleOpen} title="Open .nvx file">
              <FileUp size={16} />
            </ToolbarButton>
            <ToolbarButton onClick={handleSave} title="Download .nvx file">
              <Download size={16} />
              {isDirty && <span className="nvx-toolbar__dirty">{'\u25CF'}</span>}
            </ToolbarButton>
          </>
        )}

        <div className="nvx-toolbar-sep-v" />

        <ToolbarButton
          onClick={cycleFlavor}
          title={`Theme: ${THEME_LABELS[flavor]}`}
        >
          {THEME_ICONS[flavor]}
        </ToolbarButton>
      </div>
    </header>
  )
}

// ── ToolbarButton ──────────────────────────────────────────────────────

function ToolbarButton({
  onClick,
  title,
  children,
  active,
}: {
  onClick: () => void
  title: string
  children: ReactNode
  active?: boolean
}) {
  return (
    <button
      className={`nvx-toolbar__btn ${active ? 'nvx-toolbar__btn--active' : ''}`}
      onClick={onClick}
      title={title}
      type="button"
    >
      {children}
    </button>
  )
}
