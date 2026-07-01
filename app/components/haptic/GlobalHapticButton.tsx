"use client"

import { useState } from 'react'
import { Vibrate, Smartphone } from 'lucide-react'
import { useHaptic } from '@/lib/haptic/useHaptic'

type GlobalHapticButtonProps = {
  onToggle?: (enabled: boolean) => void
}

export default function GlobalHapticButton({ onToggle }: GlobalHapticButtonProps) {
  const { isSupported, isEnabled, enable, disable, triggerHaptic } = useHaptic()
  const [hapticEnabled, setHapticEnabled] = useState<boolean>(isEnabled)

  if (!isSupported) {
    return (
      <div className="flex items-center gap-3">
        <Smartphone className="h-4 w-4 sm:h-5 sm:w-5 text-slate-400" />
        <span className="text-sm font-semibold text-slate-400">N/A</span>
      </div>
    )
  }

  const toggleHaptic = async () => {
    if (hapticEnabled) {
      disable()
      setHapticEnabled(false)
      onToggle?.(false)
    } else {
      enable()
      // Use setTimeout to allow state to update and haptic to trigger
      setTimeout(() => triggerHaptic('success'), 50)
      setHapticEnabled(true)
      onToggle?.(true)
    }
  }

  return (
    <button
      type="button"
      aria-label={hapticEnabled ? 'Disable haptic feedback' : 'Enable haptic feedback'}
      title={hapticEnabled ? 'Haptic: On' : 'Haptic: Off'}
      onClick={toggleHaptic}
      className="group flex w-8 h-8 sm:w-10 sm:h-10 items-center justify-center rounded-full border bg-[#1a1f24] backdrop-blur-sm transition-all duration-300 active:scale-95 border-purple-400/30 text-purple-400 hover:bg-purple-400/10 hover:border-purple-400 hover:shadow-[0_0_15px_rgba(168,85,247,0.2)]"
    >
      <Vibrate className="h-4 w-4 sm:h-5 sm:w-5" />
    </button>
  )
}