import { useEffect, useRef, type ReactNode } from 'react'

/** Ventana con aspecto de pergamino. El <dialog> nativo se ocupa del foco y de la tecla Escape. */
export function Scroll({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    // autoFocus de React actúa antes de que el diálogo se abra, así que el foco se pone aquí.
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      className="scroll"
      aria-labelledby="scroll-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <div className="parchment">
        <h2 id="scroll-title">{title}</h2>
        {children}
      </div>
    </dialog>
  )
}
