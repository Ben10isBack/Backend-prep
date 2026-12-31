import React, { useRef, useEffect } from 'react'
import { X } from 'lucide-react'
export function Modal({
  title,
  children,
  close,
}: {
  title: string
  children: React.ReactNode
  close?: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        close?.()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close?.()
      }}
      aria-label={title}
    >
      <article>
        <div className="bar">
          <h2>{title}</h2>
          {close && (
            <button aria-label="Close dialog" onClick={close}>
              <X />
            </button>
          )}
        </div>
        {children}
      </article>
    </dialog>
  )
}
