'use client'
import { useState, useEffect, useCallback } from 'react'

const TESTIMONIALS = [
  {
    quote: "Depuis qu'on utilise Tableat, mes serveurs ne courent plus après les additions. Le service est devenu fluide, les clients sont contents, et moi j'ai enfin du temps pour m'occuper de la salle.",
    name: "Karim B.",
    role: "Gérant · Restaurant Menara",
    city: "Casablanca",
    initials: "KB",
    color: "bg-[#C84B31]",
  },
  {
    quote: "Mes clients étrangers adorent pouvoir commander en anglais sans avoir à expliquer quoi que ce soit. Et pour moi, avoir les vrais chiffres de mon restaurant chaque matin, c'est une vraie différence.",
    name: "Nadia A.",
    role: "Propriétaire · Restaurant Asli",
    city: "Marrakech",
    initials: "NA",
    color: "bg-[#111828]",
  },
  {
    quote: "L'installation s'est faite en moins de 24 heures. Le lendemain, mes tables avaient déjà les QR codes. Aucune formation nécessaire pour l'équipe. Ils ont tout compris en 5 minutes. Je regrette de ne pas l'avoir fait avant.",
    name: "Youssef M.",
    role: "Directeur · Café Chams Al Lil",
    city: "Rabat",
    initials: "YM",
    color: "bg-[#C84B31]",
  },
]

export default function TestimonialsSection() {
  const [current, setCurrent] = useState(0)
  const [animating, setAnimating] = useState(false)

  const goTo = useCallback((idx: number) => {
    if (animating || idx === current) return
    setAnimating(true)
    setTimeout(() => {
      setCurrent(idx)
      setAnimating(false)
    }, 300)
  }, [animating, current])

  // Auto-play
  useEffect(() => {
    const timer = setInterval(() => {
      goTo((current + 1) % TESTIMONIALS.length)
    }, 5000)
    return () => clearInterval(timer)
  }, [current, goTo])

  const t = TESTIMONIALS[current]

  return (
    <section className="py-24 px-5 sm:px-8 bg-[#F7F8FA]" aria-label="Témoignages clients">
      <div className="max-w-4xl mx-auto">

        {/* Header */}
        <div className="text-center mb-14">
          <p className="text-[#C84B31] text-xs font-bold uppercase tracking-widest mb-3">
            Témoignages
          </p>
          <h2 className="font-playfair text-3xl sm:text-4xl font-bold text-[#111828] leading-tight">
            Ce que les restaurateurs disent de Tableat
          </h2>
        </div>

        {/* Card */}
        <div className="relative bg-white rounded-3xl p-8 sm:p-12 shadow-[0_8px_48px_rgba(17,24,40,0.08)] min-h-[220px]">

          {/* Quote mark */}
          <div
            className="absolute top-8 left-8 sm:top-10 sm:left-10 text-[80px] sm:text-[96px] leading-none text-[#F7F8FA] font-playfair font-bold select-none"
            aria-hidden="true"
          >
            "
          </div>

          <div className={`transition-all duration-300 ${animating ? 'opacity-0 translate-y-2' : 'opacity-100 translate-y-0'}`}>
            <p className="font-playfair text-lg sm:text-xl text-[#111828] leading-relaxed mb-8 relative z-10 max-w-2xl">
              « {t.quote} »
            </p>

            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-2xl ${t.color} flex items-center justify-center text-white text-sm font-bold flex-shrink-0`}>
                {t.initials}
              </div>
              <div>
                <p className="font-semibold text-[#111828] text-sm">{t.name}</p>
                <p className="text-[#99A1AF] text-xs mt-0.5">{t.role} · {t.city}</p>
              </div>

              {/* Stars */}
              <div className="ml-auto flex items-center gap-0.5" aria-label="5 étoiles">
                {[...Array(5)].map((_, i) => (
                  <svg key={i} className="w-4 h-4 text-amber-400" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Dots */}
        <div className="flex items-center justify-center gap-3 mt-8">
          {TESTIMONIALS.map((_, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              className={`transition-all duration-300 rounded-full ${
                i === current
                  ? 'bg-[#C84B31] w-8 h-2.5'
                  : 'bg-[#99A1AF]/30 w-2.5 h-2.5 hover:bg-[#99A1AF]/60'
              }`}
              aria-label={`Témoignage ${i + 1}`}
              aria-pressed={i === current}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
