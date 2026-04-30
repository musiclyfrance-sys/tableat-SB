'use client'
import { useState, useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'

/* ═══════════════════════════════════
   TYPES
═══════════════════════════════════ */

type Choice = { id: string; label: string }

type BotMsgInput =
  | { role: 'bot'; type: 'text'; content: string }
  | { role: 'bot'; type: 'choices'; content: string; choices: Choice[] }
  | { role: 'bot'; type: 'recap'; content: string; snapshot: FormData }

type UserMsgInput = { role: 'user'; content: string }

type Msg = (BotMsgInput | UserMsgInput) & { id: number }

type FormData = {
  name: string
  restaurant: string
  city: string
  phone: string
  email: string
  pack: string
}

type Step =
  | 'name'
  | 'restaurant'
  | 'city'
  | 'phone'
  | 'email'
  | 'pack'
  | 'confirm'
  | 'submitting'
  | 'done'

/* ═══════════════════════════════════
   DATA
═══════════════════════════════════ */

const PACK_CHOICES: Choice[] = [
  { id: 'essentiel', label: 'Essentiel · 349 MAD' },
  { id: 'business', label: 'Business · 899 MAD ★' },
  { id: 'signature', label: 'Signature · 1499 MAD' },
  { id: 'unsure', label: 'Je ne sais pas encore' },
]

const PACK_LABELS: Record<string, string> = {
  essentiel: 'Essentiel · 349 MAD',
  business: 'Business · 899 MAD',
  signature: 'Signature · 1499 MAD',
  unsure: 'Je ne sais pas encore',
}

/* ═══════════════════════════════════
   COMPONENT
═══════════════════════════════════ */

export default function DemoForm() {
  const [messages, setMessages] = useState<Msg[]>([])
  const [step, setStep] = useState<Step>('name')
  const [data, setData] = useState<FormData>({
    name: '', restaurant: '', city: '', phone: '', email: '', pack: '',
  })
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [submitError, setSubmitError] = useState(false)

  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const idCounter = useRef(0)
  const nextId = () => ++idCounter.current

  /* ── auto-scroll bottom on new message ── */
  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [messages, isTyping])

  /* ── send bot message after typing delay ── */
  const sendBotMessage = useCallback((msg: BotMsgInput, delay = 750) => {
    setIsTyping(true)
    setTimeout(() => {
      setIsTyping(false)
      setMessages((m) => [...m, { ...msg, id: nextId() }])
    }, delay)
  }, [])

  /* ── initial greeting ── */
  useEffect(() => {
    sendBotMessage(
      { role: 'bot', type: 'text', content: 'Bonjour 👋 Comment vous appelez-vous ?' },
      500
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const firstName = data.name.trim().split(' ')[0]

  /* ── auto-focus input when active ── */
  const inputDisabled =
    step === 'pack' || step === 'confirm' || step === 'submitting' || step === 'done'

  useEffect(() => {
    if (!inputDisabled && !isTyping) {
      const t = setTimeout(() => inputRef.current?.focus(), 50)
      return () => clearTimeout(t)
    }
  }, [inputDisabled, isTyping, step])

  /* ── handle text submit ── */
  function handleSendText() {
    const value = input.trim()
    if (!value || inputDisabled) return

    const newData = { ...data, [step]: value }
    setData(newData)
    setMessages((m) => [...m, { id: nextId(), role: 'user', content: value }])
    setInput('')

    setTimeout(() => {
      switch (step) {
        case 'name':
          setStep('restaurant')
          sendBotMessage({
            role: 'bot',
            type: 'text',
            content: `Enchanté ${value.split(' ')[0]}. Et le nom de votre restaurant ?`,
          })
          break
        case 'restaurant':
          setStep('city')
          sendBotMessage({
            role: 'bot',
            type: 'text',
            content: `Dans quelle ville se trouve ${value} ?`,
          })
          break
        case 'city':
          setStep('phone')
          sendBotMessage({
            role: 'bot',
            type: 'text',
            content: 'Sur quel numéro on peut vous appeler ?',
          })
          break
        case 'phone':
          setStep('email')
          sendBotMessage({
            role: 'bot',
            type: 'text',
            content: 'Et votre email pour le suivi ?',
          })
          break
        case 'email':
          setStep('pack')
          sendBotMessage({
            role: 'bot',
            type: 'choices',
            content: 'Une préférence de pack ?',
            choices: PACK_CHOICES,
          })
          break
      }
    }, 180)
  }

  /* ── handle pack choice ── */
  function handleChoice(choiceId: string) {
    if (step !== 'pack') return
    const newData = { ...data, pack: choiceId }
    setData(newData)
    setMessages((m) => [
      ...m,
      { id: nextId(), role: 'user', content: PACK_LABELS[choiceId] },
    ])

    setTimeout(() => {
      setStep('confirm')
      sendBotMessage(
        {
          role: 'bot',
          type: 'recap',
          content: `Parfait ${firstName} ! Voici ce qu'on a noté :`,
          snapshot: newData,
        },
        900
      )
    }, 200)
  }

  /* ── handle confirm submit ── */
  async function handleConfirm() {
    if (step !== 'confirm') return
    setStep('submitting')
    setSubmitError(false)
    setMessages((m) => [
      ...m,
      { id: nextId(), role: 'user', content: 'Confirmer ma demande ✓' },
    ])

    try {
      const res = await fetch('/api/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) throw new Error('failed')

      setStep('done')
      sendBotMessage(
        {
          role: 'bot',
          type: 'text',
          content: `Bien reçu 🎉 Notre équipe vous contacte au ${data.phone} dans les 24 heures.`,
        },
        1000
      )
    } catch {
      setSubmitError(true)
      setStep('confirm')
    }
  }

  /* ── input attrs by step ── */
  function placeholder(): string {
    switch (step) {
      case 'name': return 'Ahmed El Idrissi'
      case 'restaurant': return 'Le Jardin'
      case 'city': return 'Casablanca'
      case 'phone': return '+212 6XX XXX XXX'
      case 'email': return 'contact@restaurant.ma'
      default: return ''
    }
  }
  function inputType(): string {
    if (step === 'phone') return 'tel'
    if (step === 'email') return 'email'
    return 'text'
  }
  function autoComplete(): string {
    switch (step) {
      case 'name': return 'name'
      case 'restaurant': return 'organization'
      case 'city': return 'address-level2'
      case 'phone': return 'tel'
      case 'email': return 'email'
      default: return 'off'
    }
  }

  /* ═══════════════════════════════════
     RENDER
  ═══════════════════════════════════ */
  return (
    <section className="relative bg-gradient-to-b from-[#F7F8FA] via-white to-white pt-10 pb-16 sm:pt-16 sm:pb-24 px-4 sm:px-8 overflow-hidden">
      {/* Decorative orbs */}
      <div className="absolute top-1/3 right-0 w-72 sm:w-96 h-72 sm:h-96 rounded-full bg-[#C84B31] opacity-[0.06] blur-3xl pointer-events-none" aria-hidden="true" />
      <div className="absolute bottom-1/4 left-0 w-72 sm:w-96 h-72 sm:h-96 rounded-full bg-[#111828] opacity-[0.04] blur-3xl pointer-events-none" aria-hidden="true" />

      <div className="relative max-w-xl mx-auto">

        {/* ── Header ── */}
        <div className="text-center mb-8 sm:mb-10">
          <p className="text-[#C84B31] text-[11px] sm:text-xs font-bold uppercase tracking-[0.22em] mb-4 animate-fade-in">
            Démo gratuite · Réponse 24h
          </p>
          <h1 className="font-playfair text-[40px] leading-[1.05] sm:text-5xl lg:text-6xl font-bold text-[#111828] tracking-tight mb-4 animate-fade-in-up">
            Voyez Tableat<br />
            <em className="text-[#C84B31] not-italic">en action.</em>
          </h1>
          <p className="text-[#6B6B6B] text-base sm:text-lg leading-relaxed animate-fade-in-up delay-100 max-w-md mx-auto">
            On discute, vous décidez. Sans engagement.
          </p>
        </div>

        {/* ── Chat card ── */}
        <div className="bg-white rounded-3xl shadow-[0_24px_60px_-15px_rgba(17,24,40,0.18)] border border-[#F0F0F0] overflow-hidden flex flex-col h-[68vh] min-h-[480px] max-h-[640px] sm:h-[600px] animate-fade-in-up delay-200">

          {/* Chat header */}
          <div className="flex items-center gap-3 px-5 py-4 border-b border-[#F0F0F0] bg-white">
            <div className="relative flex-shrink-0">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#C84B31] to-[#E26B4D] flex items-center justify-center text-white text-sm font-bold shadow-md shadow-[#C84B31]/30">
                T
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-green-500 border-2 border-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-[#111828] text-sm">Tableat</p>
              <p className="text-[11px] text-[#6B6B6B] flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                En ligne · répond en quelques secondes
              </p>
            </div>
          </div>

          {/* Chat body */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-5 py-6 bg-[#FAFAFA] flex flex-col gap-3 scroll-smooth"
          >
            {messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                msg={msg}
                onChoice={handleChoice}
                onConfirm={handleConfirm}
                isSubmitting={step === 'submitting'}
                isDone={step === 'done'}
              />
            ))}

            {isTyping && <TypingIndicator />}

            {submitError && (
              <div className="text-[#C84B31] text-xs text-center py-2 animate-fade-in">
                Erreur d&apos;envoi. Vérifiez votre connexion ou réessayez.
              </div>
            )}
          </div>

          {/* Chat footer (input or done CTA) */}
          {step === 'done' ? (
            <Link
              href="/"
              className="block bg-[#111828] hover:bg-[#1C2C44] text-white text-sm font-semibold text-center py-4 transition-colors"
            >
              Retour à l&apos;accueil →
            </Link>
          ) : (
            <div className="border-t border-[#F0F0F0] bg-white px-3 py-3 sm:px-4 sm:py-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  handleSendText()
                }}
                className="flex items-center gap-2"
              >
                <input
                  ref={inputRef}
                  type={inputType()}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={inputDisabled ? '' : placeholder()}
                  disabled={inputDisabled}
                  autoComplete={autoComplete()}
                  className="flex-1 min-w-0 px-5 py-3.5 rounded-full border border-[#E5E7EB] text-base text-[#111828] placeholder:text-[#9B9B9B] bg-[#F7F8FA] focus:outline-none focus:bg-white focus:border-[#C84B31] focus:ring-4 focus:ring-[#C84B31]/15 disabled:opacity-50 transition-all duration-200"
                />
                <button
                  type="submit"
                  disabled={inputDisabled || !input.trim()}
                  aria-label="Envoyer"
                  className="flex-shrink-0 w-12 h-12 sm:w-13 sm:h-13 rounded-full bg-[#C84B31] hover:bg-[#A83A24] disabled:bg-[#E5E7EB] disabled:cursor-not-allowed text-white inline-flex items-center justify-center shadow-lg shadow-[#C84B31]/30 hover:shadow-xl hover:shadow-[#C84B31]/40 disabled:shadow-none active:scale-95 transition-all duration-200"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 19V5M5 12l7-7 7 7" />
                  </svg>
                </button>
              </form>
            </div>
          )}

        </div>

        {/* Trust line */}
        <p className="text-xs text-[#6B6B6B] text-center mt-6 flex items-center justify-center gap-2">
          <svg className="w-3.5 h-3.5 text-[#6B6B6B]/70 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 15v2m0-13a4 4 0 014 4v3H8V8a4 4 0 014-4zm-6 7h12a2 2 0 012 2v6a2 2 0 01-2 2H6a2 2 0 01-2-2v-6a2 2 0 012-2z" />
            </svg>
          Vos données sont protégées · Aucun engagement
        </p>
      </div>
    </section>
  )
}

/* ═══════════════════════════════════
   BOT AVATAR
═══════════════════════════════════ */
function BotAvatar() {
  return (
    <div className="flex-shrink-0 w-7 h-7 rounded-xl bg-gradient-to-br from-[#C84B31] to-[#E26B4D] flex items-center justify-center text-white text-[10px] font-bold shadow-sm shadow-[#C84B31]/30">
      T
    </div>
  )
}

/* ═══════════════════════════════════
   TYPING INDICATOR
═══════════════════════════════════ */
function TypingIndicator() {
  return (
    <div className="flex items-end gap-2 animate-bubble-in">
      <BotAvatar />
      <div className="bg-white border border-[#F0F0F0] rounded-3xl rounded-bl-md px-4 py-3.5 flex items-center gap-1.5 shadow-sm">
        <span className="w-2 h-2 bg-[#9B9B9B] rounded-full animate-bounce-dot" style={{ animationDelay: '0ms' }} />
        <span className="w-2 h-2 bg-[#9B9B9B] rounded-full animate-bounce-dot" style={{ animationDelay: '160ms' }} />
        <span className="w-2 h-2 bg-[#9B9B9B] rounded-full animate-bounce-dot" style={{ animationDelay: '320ms' }} />
      </div>
    </div>
  )
}

/* ═══════════════════════════════════
   MESSAGE BUBBLE
═══════════════════════════════════ */
function MessageBubble({
  msg, onChoice, onConfirm, isSubmitting, isDone,
}: {
  msg: Msg
  onChoice: (id: string) => void
  onConfirm: () => void
  isSubmitting: boolean
  isDone: boolean
}) {
  /* USER bubble */
  if (msg.role === 'user') {
    return (
      <div className="flex justify-end animate-bubble-in">
        <div className="bg-gradient-to-br from-[#C84B31] to-[#D85A3F] text-white text-sm sm:text-[15px] leading-relaxed px-4 py-2.5 rounded-3xl rounded-br-md max-w-[80%] shadow-md shadow-[#C84B31]/20 break-words">
          {msg.content}
        </div>
      </div>
    )
  }

  /* BOT text */
  if (msg.type === 'text') {
    return (
      <div className="flex items-end gap-2 animate-bubble-in">
        <BotAvatar />
        <div className="bg-white border border-[#F0F0F0] text-[#111828] text-sm sm:text-[15px] leading-relaxed px-4 py-2.5 rounded-3xl rounded-bl-md max-w-[80%] shadow-sm break-words">
          {msg.content}
        </div>
      </div>
    )
  }

  /* BOT choices (pack selection) */
  if (msg.type === 'choices') {
    return (
      <div className="flex flex-col gap-3 animate-bubble-in">
        <div className="flex items-end gap-2">
          <BotAvatar />
          <div className="bg-white border border-[#F0F0F0] text-[#111828] text-sm sm:text-[15px] leading-relaxed px-4 py-2.5 rounded-3xl rounded-bl-md max-w-[80%] shadow-sm">
            {msg.content}
          </div>
        </div>
        <div className="flex flex-wrap gap-2 ml-9 max-w-[calc(100%-36px)]">
          {msg.choices.map((c) => (
            <button
              key={c.id}
              onClick={() => onChoice(c.id)}
              className="px-4 py-2.5 bg-white border border-[#C84B31]/40 text-[#C84B31] rounded-full text-xs sm:text-sm font-semibold hover:bg-[#C84B31] hover:text-white hover:border-[#C84B31] hover:shadow-md hover:shadow-[#C84B31]/20 active:scale-95 transition-all duration-150 whitespace-nowrap"
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>
    )
  }

  /* BOT recap (with confirm button) */
  if (msg.type === 'recap') {
    return (
      <div className="flex flex-col gap-3 animate-bubble-in">
        <div className="flex items-end gap-2">
          <BotAvatar />
          <div className="bg-white border border-[#F0F0F0] text-[#111828] text-sm sm:text-[15px] leading-relaxed px-4 py-2.5 rounded-3xl rounded-bl-md max-w-[80%] shadow-sm">
            {msg.content}
          </div>
        </div>
        <div className="ml-9 bg-[#F7F8FA] rounded-2xl p-4 border border-[#E5E7EB] flex flex-col gap-2.5 max-w-[calc(100%-36px)]">
          <RecapLine icon="👤" label={msg.snapshot.name} />
          <RecapLine icon="🍽" label={`${msg.snapshot.restaurant} · ${msg.snapshot.city}`} />
          <RecapLine icon="📞" label={msg.snapshot.phone} />
          <RecapLine icon="📧" label={msg.snapshot.email} />
          <RecapLine icon="📦" label={PACK_LABELS[msg.snapshot.pack] || '—'} />
        </div>
        {!isDone && (
          <button
            onClick={onConfirm}
            disabled={isSubmitting}
            className="ml-9 mt-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#C84B31] hover:bg-[#A83A24] disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold shadow-lg shadow-[#C84B31]/30 hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 max-w-[calc(100%-36px)] w-fit"
          >
            {isSubmitting ? (
              <>
                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Envoi...
              </>
            ) : (
              <>
                Confirmer ma demande
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.75} d="M5 13l4 4L19 7" />
                </svg>
              </>
            )}
          </button>
        )}
      </div>
    )
  }

  return null
}

function RecapLine({ icon, label }: { icon: string; label: string }) {
  return (
    <div className="flex items-center gap-2.5 text-sm text-[#111828]">
      <span className="text-base flex-shrink-0">{icon}</span>
      <span className="truncate">{label}</span>
    </div>
  )
}
