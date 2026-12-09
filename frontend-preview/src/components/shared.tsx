import * as Dialog from '@radix-ui/react-dialog'
import { Link } from 'react-router-dom'
import { X, FlaskConical } from 'lucide-react'
import type { ReactNode } from 'react'
export function Brand() {
  return (
    <Link to="/" aria-label="AspirasiLens, beranda" className="brand">
      <img src="/lens.svg" width="38" height="38" alt="" />
      <span>
        Aspirasi<span>Lens</span>
      </span>
    </Link>
  )
}
export function PreviewNotice() {
  return (
    <span className="preview-pill">
      <FlaskConical size={14} />
      Preview <i /> Data simulasi
    </span>
  )
}
export function Overlay({
  title,
  open,
  onClose,
  children,
  drawer = false,
}: {
  title: string
  open: boolean
  onClose: () => void
  children: ReactNode
  drawer?: boolean
}) {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(value) => {
        if (!value) onClose()
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="backdrop" />
        <Dialog.Content aria-describedby={undefined} className={drawer ? 'overlay drawer' : 'overlay'}>
          <div className="overlay-head">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close className="icon-btn" aria-label="Tutup">
              <X size={20} />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
