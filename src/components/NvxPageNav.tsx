/**
 * NvxPageNav — Left-side page navigation panel
 * Shows thumbnails of tldraw pages, allows switching and adding pages.
 */

import { useState, useEffect, useCallback } from 'react'
import { useEditorStore } from '@/store/editor'
import { Plus } from 'lucide-react'

export function NvxPageNav() {
  const [pages, setPages] = useState<{ id: string; name: string }[]>([])
  const [currentPageId, setCurrentPageId] = useState<string>('')
  const mode = useEditorStore((s) => s.mode)

  useEffect(() => {
    const sync = () => {
      const editor = useEditorStore.getState().tldrawEditor
      if (!editor) return

      const allPages = editor.getPages().map((p) => ({ id: p.id, name: p.name }))
      setPages(allPages)
      setCurrentPageId(editor.getCurrentPageId())
    }

    sync()
    const interval = setInterval(sync, 500)
    return () => clearInterval(interval)
  }, [])

  const switchPage = useCallback((pageId: string) => {
    const editor = useEditorStore.getState().tldrawEditor
    if (!editor) return
    editor.setCurrentPage(pageId as any)
    setCurrentPageId(pageId)
  }, [])

  const addPage = useCallback(() => {
    const editor = useEditorStore.getState().tldrawEditor
    if (!editor) return
    const id = `page:${Date.now()}` as any
    editor.createPage({ id, name: `Page ${pages.length + 1}` })
    editor.setCurrentPage(id)
    setCurrentPageId(id)
  }, [pages.length])

  if (mode === 'view') return null

  return (
    <div className="nvx-page-nav">
      <span className="nvx-page-nav-label">Pages</span>
      {pages.map((page, i) => (
        <div
          key={page.id}
          className={`nvx-page-thumb ${page.id === currentPageId ? 'active' : ''}`}
          onClick={() => switchPage(page.id)}
          title={page.name}
        >
          {i + 1}
        </div>
      ))}
      <div className="nvx-page-nav-actions">
        <button className="nvx-page-nav-btn" onClick={addPage} title="Add page">
          <Plus size={14} />
        </button>
      </div>
    </div>
  )
}
