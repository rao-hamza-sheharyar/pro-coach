import type { ReactNode } from 'react'

export default function Modal({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-10 flex items-start justify-center overflow-y-auto bg-black/40 p-4" role="dialog" aria-modal="true">
      <div className="my-8 w-full max-w-2xl rounded-lg bg-white p-6 shadow-lg">{children}</div>
    </div>
  )
}
