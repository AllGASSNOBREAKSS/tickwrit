import { Steps } from 'loading-dev'
import { motion } from 'motion/react'
import { useEffect } from 'react'
import Typewriter from '@/components/fancy/text/typewriter'
import { LogoMark } from './logo'

/** Boot: the logo types itself out while a spinner runs. ~1s total, skippable by click or any key. */
export const BOOT_MS = 1000

export function BootScreen({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = window.setTimeout(onDone, BOOT_MS)
    const skip = () => onDone()
    window.addEventListener('keydown', skip)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener('keydown', skip)
    }
  }, [onDone])

  return (
    <motion.div
      role="status"
      aria-label="Loading TICKWRIT"
      onClick={onDone}
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 grid cursor-pointer place-items-center bg-bg"
    >
      <div className="flex flex-col items-center gap-5">
        <LogoMark className="size-16" draw />
        <Typewriter
          as="p"
          text="TICKWRIT"
          speed={60}
          loop={false}
          cursorChar="▌"
          className="font-display text-3xl tracking-[0.3em] text-cream"
          cursorClassName="ml-1 text-cream"
        />
        <span className="flex items-center gap-2 text-xs text-cream-dim">
          <Steps size={16} color="var(--cream)" duration={900} />
          warming the tape · click to skip
        </span>
      </div>
    </motion.div>
  )
}
