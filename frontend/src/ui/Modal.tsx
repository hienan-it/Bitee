import { useEffect, useRef, type ReactNode } from 'react'

interface ModalProps {
  title: string
  /** Escape, or a tap outside. */
  onClose: () => void
  children: ReactNode
}

/** A modal native `<dialog>`: it keeps the focus inside and blocks the page behind it. */
export function Modal({ title, onClose, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        // The dialog's content fills it, so a click on the element itself is on the backdrop.
        if (event.target === event.currentTarget) onClose()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-white p-0 shadow-xl backdrop:bg-black/50"
    >
      <div className="flex flex-col gap-3 p-5">
        <h2 className="text-center text-xl font-semibold">{title}</h2>
        {children}
      </div>
    </dialog>
  )
}
