import React, { useEffect, useState } from 'react'
import { ArrowLeft } from 'lucide-react'

/**
 * Clean blank destination page for Mochileros x Colombia (kept intentionally blank
 * per brief while focusing on the interactive studio desk UI and transition).
 */
export default function OrchidModal({ isOpen, onClose }) {
  const [entered, setEntered] = useState(false)

  useEffect(() => {
    if (isOpen) {
      const id = requestAnimationFrame(() => setEntered(true))
      return () => cancelAnimationFrame(id)
    }
    setEntered(false)
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div
      role="dialog"
      aria-label="Mochileros x Colombia"
      className={`fixed inset-0 z-50 bg-[#FAF8F4] text-[#1C1A17] transition-opacity duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        entered ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <header className="px-6 sm:px-10 py-6 flex items-center justify-between">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#4A453E] hover:text-[#1C1A17] transition-colors duration-150"
          style={{ minHeight: 36, minWidth: 0 }}
        >
          <ArrowLeft size={16} />
          <span>Back to home</span>
        </button>
      </header>
    </div>
  )
}
