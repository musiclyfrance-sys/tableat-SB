'use client'
import { useEffect, useRef, useState } from 'react'

/**
 * CountUp — animation d'un compteur qui s'accélère de 0 jusqu'au chiffre final.
 * Démarre quand le composant entre dans la vue (IntersectionObserver).
 * Respecte la préférence "réduire les animations" du système.
 */
export default function CountUp({
  end,
  duration = 1600,
  className,
}: {
  end: number
  duration?: number
  className?: string
}) {
  const [count, setCount] = useState(0)
  const [started, setStarted] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)

  // Détecte quand l'élément entre dans la vue
  useEffect(() => {
    const node = ref.current
    if (!node) return

    // Si l'utilisateur préfère pas d'animation, on affiche directement le chiffre final
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion) {
      setCount(end)
      setStarted(true)
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started) {
          setStarted(true)
          observer.disconnect()
        }
      },
      { threshold: 0.4 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [started, end])

  // Lance l'animation
  useEffect(() => {
    if (!started) return
    let raf = 0
    const startTime = performance.now()

    const step = (now: number) => {
      const elapsed = now - startTime
      const progress = Math.min(elapsed / duration, 1)
      // Ease-out cubique : démarre vite, ralentit à la fin
      const eased = 1 - Math.pow(1 - progress, 3)
      setCount(Math.floor(eased * end))
      if (progress < 1) {
        raf = requestAnimationFrame(step)
      } else {
        setCount(end)
      }
    }

    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [started, end, duration])

  return <span ref={ref} className={className}>{count}</span>
}
