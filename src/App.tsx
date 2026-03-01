/**
 * App — Root application layout
 * Renders the toolbar above the NVX editor canvas.
 */

import { NvxEditor } from '@/components/NvxEditor'
import { NvxToolbar } from '@/components/NvxToolbar'

export default function App() {
  return (
    <>
      <NvxToolbar />
      <NvxEditor />
    </>
  )
}
