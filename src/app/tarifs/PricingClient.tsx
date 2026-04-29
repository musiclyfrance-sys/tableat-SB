'use client'

import { useState } from 'react'
import Link from 'next/link'

/* ─── Icônes ─── */
const Check = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="20 6 9 17 4 12" />
  </svg>
)
const X = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
  </svg>
)
const Arrow = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
  </svg>
)
const Chev = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="6 9 12 15 18 9" />
  </svg>
)
const Gift = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="20 12 20 22 4 22 4 12" /><rect x="2" y="7" width="20" height="5" /><line x1="12" y1="22" x2="12" y2="7" /><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" /><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
  </svg>
)
const Plus = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
  </svg>
)
const Camera = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" />
  </svg>
)
const Tag = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" /><line x1="7" y1="7" x2="7.01" y2="7" />
  </svg>
)
const Layout = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" /><line x1="3" y1="9" x2="21" y2="9" /><line x1="9" y1="21" x2="9" y2="9" />
  </svg>
)
const Wrench = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
  </svg>
)

/* ─── Types ─── */
type FeatureRow = ['plus' | 'check', string]
type CompareValue = boolean | string
type ComparePack = { category: string; rows: [string, CompareValue, CompareValue, CompareValue][] }

/* ─── Data ─── */
const PLANS = [
  {
    id: 'essentiel',
    name: 'Essentiel',
    tagline: "Tout ce qu'il faut pour digitaliser votre service.",
    monthly: 349,
    annual: 314,
    annualTotal: 3768,
    monthlySavings: 35,
    yearlySavings: 420,
    bonusAnnuel: 'Stickers QR code pour vos tables',
    features: [
      ['plus', 'QR code & menu digital trilingue (FR/AR/EN)'],
      ['plus', 'Personnalisation menu illimitée'],
      ['plus', '3 vues (Manager · Serveur · Cuisine)'],
      ['plus', 'Paiement Carte · Cash · TPE'],
      ['plus', "Partage d'addition entre convives"],
      ['plus', 'Comptabilité basique'],
      ['plus', 'Analytics basiques · 30 derniers jours'],
      ['plus', 'Setup en autonomie (guides + vidéos)'],
      ['plus', 'Support email multilingue'],
    ] as FeatureRow[],
  },
  {
    id: 'business',
    name: 'Business',
    tagline: 'Transformez votre service en machine à revenus.',
    monthly: 899,
    annual: 809,
    annualTotal: 9708,
    monthlySavings: 90,
    yearlySavings: 1080,
    bonusAnnuel: 'Stickers QR code pour vos tables',
    features: [
      ['check', "Tout ce qu'inclut Essentiel"],
      ['plus', 'Bouton appel serveur depuis la table'],
      ['plus', 'Assignation des serveurs par table'],
      ['plus', 'Avis Google / TripAdvisor automatiques'],
      ['plus', 'Coupons & codes promo personnalisés'],
      ['plus', 'Comparaison de périodes'],
      ['plus', 'Analytics avancés · 90 derniers jours'],
      ['plus', 'Comptabilité avancée'],
      ['plus', 'Répartition des pourboires'],
      ['plus', 'Setup assisté'],
      ['plus', 'Support WhatsApp prioritaire 7j/7'],
    ] as FeatureRow[],
  },
  {
    id: 'signature',
    name: 'Signature',
    tagline: "Orchestrez votre établissement, dans les moindres détails.",
    monthly: 1499,
    annual: 1349,
    annualTotal: 16188,
    monthlySavings: 150,
    yearlySavings: 1800,
    bonusAnnuel: 'Installation & formation + Stickers QR code',
    features: [
      ['check', "Tout ce qu'inclut Business"],
      ['plus', 'Suivi de la préparation des plats en temps réel'],
      ['plus', 'Gestion de stock par plat (alertes rupture)'],
      ['plus', 'Connexion Wi-Fi en un clic depuis le menu'],
      ['plus', 'Insights IA & recommandations'],
      ['plus', 'Personnalisation avancée du menu'],
      ['plus', 'Analytics avancés · historique illimité'],
      ['plus', 'Comptabilité complète (régularisations, exports)'],
      ['plus', 'Caisse : clôture & écarts'],
      ['plus', 'Rapport de clôture détaillé'],
      ['plus', 'Installation & formation dans votre restaurant'],
      ['plus', 'Account manager dédié + WhatsApp'],
    ] as FeatureRow[],
  },
]

const ADDONS: { icon: 'camera' | 'tag' | 'layout' | 'wrench'; title: string; desc: string; price: string; pnote: string }[] = [
  { icon: 'camera', title: 'Photo pro de vos plats', desc: 'Séance photo professionnelle, retouche incluse', price: '3 000 MAD', pnote: 'Paiement unique' },
  { icon: 'tag', title: 'Pack stickers QR', desc: 'Stickers résistants pour vos tables', price: '20 MAD / unité', pnote: 'Min. 10 unités · 200 MAD min' },
  { icon: 'layout', title: 'Chevalet personnalisé', desc: 'Support de table avec QR code & branding', price: '50 MAD / unité', pnote: 'Min. 10 unités · 500 MAD min' },
  { icon: 'wrench', title: 'Installation & formation', desc: 'On vient dans votre restaurant tout installer et former votre équipe', price: '1 500 MAD', pnote: 'Paiement unique' },
]

const CUSTOM_CASES: { label: string; highlight?: boolean }[] = [
  { label: 'Chaînes & groupes de restaurants' },
  { label: 'Hôtels & resorts' },
  { label: 'Restaurants à concept original' },
  { label: 'Événementiel & traiteurs' },
  { label: 'Intégrations sur mesure (ERP, compta…)' },
  { label: 'Tout autre besoin spécifique', highlight: true },
]

const COMPARE: ComparePack[] = [
  {
    category: 'Cœur opérationnel',
    rows: [
      ['QR code & menu digital trilingue (FR/AR/EN)', true, true, true],
      ['Personnalisation menu', true, true, true],
      ['3 vues (Manager, Serveur, Cuisine)', true, true, true],
      ['Paiement Carte · Cash · TPE', true, true, true],
      ["Partage d'addition entre convives", true, true, true],
      ['Bouton appel serveur depuis la table', false, true, true],
      ['Assignation des serveurs par table', false, true, true],
      ['Suivi préparation des plats en temps réel', false, false, true],
      ['Gestion de stock par plat (alertes rupture)', false, false, true],
      ['Connexion Wi-Fi en un clic depuis le menu', false, false, true],
    ],
  },
  {
    category: 'Engagement client & croissance',
    rows: [
      ['Avis automatiques Google / TripAdvisor', false, true, true],
      ['Coupons & codes promo personnalisés', false, true, true],
      ['Insights IA & recommandations', false, false, true],
    ],
  },
  {
    category: 'Analytics & pilotage',
    rows: [
      ["Type d'analytics", 'Basiques', 'Avancés', 'Avancés'],
      ['Historique de données', '30 jours', '90 jours', 'Illimité'],
      ['Comparaison de périodes', false, true, true],
      ['Heures de pointe & panier moyen', false, true, true],
      ['Tracking par variante de plat', false, true, true],
    ],
  },
  {
    category: 'Comptabilité & caisse',
    rows: [
      ['Niveau de comptabilité', 'Basique', 'Avancée', 'Complète'],
      ['CA jour, ventilation Carte/Cash', true, true, true],
      ['Clôture de caisse automatique', true, true, true],
      ['Répartition des pourboires', false, true, true],
      ['Caisse : gestion des écarts', false, false, true],
      ['Régularisations & exports comptables', false, false, true],
      ['Rapport de clôture détaillé', false, false, true],
    ],
  },
  {
    category: 'Branding & personnalisation',
    rows: [['Personnalisation avancée du menu', false, false, true]],
  },
  {
    category: 'Setup & accompagnement',
    rows: [
      ['Setup', 'Autonomie', 'Assisté', 'Sur place + formation'],
      ['Onboarding équipe', false, false, true],
    ],
  },
  {
    category: 'Support',
    rows: [
      ['Canal de support', 'Email multilingue', 'WhatsApp prioritaire', 'Account manager + WhatsApp'],
      ['Disponibilité', 'Heures bureau', '7j / 7', '7j / 7 dédié'],
    ],
  },
  {
    category: 'Bonus engagement annuel',
    rows: [
      ['Stickers QR code pour vos tables', 'Offert', 'Offert', 'Offert'],
      ['Installation & formation (1 500 MAD)', false, false, 'Offert'],
    ],
  },
]

const FAQS = [
  {
    q: "Le premier mois est-il vraiment gratuit ?",
    a: "Oui, sur tous les packs. Vous testez Tableat pendant 30 jours et vous n'êtes facturé qu'à partir du deuxième mois, uniquement si vous décidez de continuer.",
  },
  {
    q: "Est-ce qu'il y a des frais cachés ?",
    a: "Aucun. Tableat fonctionne sur abonnement mensuel ou annuel, sans commission sur vos transactions ni frais de mise en service. Le prix affiché est le prix payé.",
  },
  {
    q: "Je peux changer de pack à tout moment ?",
    a: "Oui. Vous pouvez passer d'un pack à un autre quand vous voulez, depuis votre tableau de bord. Le changement prend effet au mois suivant et la différence est ajustée automatiquement.",
  },
  {
    q: "Quelle est la durée d'engagement ?",
    a: "Aucune en mensuel, vous résiliez quand vous voulez. En annuel, vous bénéficiez de 10 % de réduction et d'avantages offerts.",
  },
  {
    q: "Comment se passe l'installation ?",
    a: "Selon votre pack : autonomie guidée (Essentiel), assistance en visio (Business), ou installation complète et formation chez vous (Signature). En général, votre restaurant est opérationnel en moins d'une journée.",
  },
]

const fmt = (n: number) => n.toLocaleString('fr-FR')

const addonIcon = (i: 'camera' | 'tag' | 'layout' | 'wrench') => {
  if (i === 'camera') return <Camera />
  if (i === 'tag') return <Tag />
  if (i === 'layout') return <Layout />
  return <Wrench />
}

/* ─── Component ─── */
export default function PricingClient() {
  const [billing, setBilling] = useState<'monthly' | 'annual'>('monthly')
  const [openDetails, setOpenDetails] = useState<Record<string, boolean>>({})
  const [openFAQ, setOpenFAQ] = useState<number | null>(null)
  const [mobilePackIdx, setMobilePackIdx] = useState(0)
  const [openSection, setOpenSection] = useState<number | null>(null)

  const subPriceLine = (p: typeof PLANS[number]) =>
    billing === 'monthly'
      ? `ou ${fmt(p.annual)} MAD/mois en annuel, économisez ${fmt(p.yearlySavings)} MAD/an`
      : `facturé ${fmt(p.annualTotal)} MAD/an · soit ${p.monthlySavings} MAD d'économie / mois`

  return (
    <>
      {/* ═══════════════════════════════════
          TOGGLE Mensuel / Annuel + sous-titre global
      ═══════════════════════════════════ */}
      <section className="bg-white pt-4 pb-2 px-5 sm:px-8">
        <div className="flex justify-center">
          <div className="inline-flex items-center gap-1 p-1.5 bg-[#F7F8FA] border border-[#E5E7EB] rounded-full">
            <button
              onClick={() => setBilling('monthly')}
              className={`px-5 py-2.5 rounded-full text-sm font-medium transition-colors ${
                billing === 'monthly' ? 'bg-[#111828] text-white' : 'text-[#99A1AF] hover:text-[#111828]'
              }`}
            >
              Mensuel
            </button>
            <button
              onClick={() => setBilling('annual')}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium transition-colors ${
                billing === 'annual' ? 'bg-[#111828] text-white' : 'text-[#99A1AF] hover:text-[#111828]'
              }`}
            >
              Annuel
              <span className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                billing === 'annual' ? 'bg-[#C84B31] text-white' : 'bg-[#FBE8E4] text-[#C84B31]'
              }`}>
                −10 %
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════
          PRICING CARDS
      ═══════════════════════════════════ */}
      <section className="bg-white pt-12 pb-20 px-5 sm:px-8" aria-label="Packs tarifaires">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 lg:gap-6 items-stretch">
            {PLANS.map((p) => {
              const isOpen = !!openDetails[p.id]
              const isBusiness = p.id === 'business'
              const isSignature = p.id === 'signature'
              const isEssentiel = p.id === 'essentiel'

              const baseClasses = 'reveal relative rounded-[28px] flex flex-col transition-transform duration-300'
              const cardClasses = isEssentiel
                ? `${baseClasses} bg-[#F7F8FA] border border-[#E5E7EB] text-[#111828]`
                : isBusiness
                ? `${baseClasses} bg-[#111828] text-white shadow-2xl shadow-[#111828]/30`
                : `${baseClasses} tarif-card-signature text-[#111828]`

              return (
                <div key={p.id} className={cardClasses} data-delay={isEssentiel ? '0' : isBusiness ? '100' : '200'}>
                  {/* Best seller badge animé */}
                  {isBusiness && (
                    <div className="tarif-bestseller-badge absolute -top-3.5 left-1/2 -translate-x-1/2 px-5 py-2 rounded-full text-white text-[11px] font-bold tracking-[0.2em] uppercase z-10 inline-flex items-center gap-2">
                      <span className="star text-sm leading-none">★</span>
                      Best seller
                    </div>
                  )}

                  <div className="pt-10 px-7 pb-9 sm:px-8 flex flex-col flex-1">
                    {/* Pack name + tagline */}
                    <h2 className={`font-playfair font-bold text-[30px] leading-[1.25] mb-2 ${isSignature ? 'text-[#9B8048]' : ''}`}>
                      {p.name}
                    </h2>
                    <p className={`text-sm leading-snug min-h-[48px] mb-8 ${isBusiness ? 'text-white/60' : 'text-[#6B6B6B]'}`}>
                      {p.tagline}
                    </p>

                    {/* Prix */}
                    <div className="flex items-baseline gap-1.5 mb-3">
                      <span className="font-fraunces font-medium text-[56px] leading-none tracking-[-0.02em] tnum">
                        {fmt(billing === 'monthly' ? p.monthly : p.annual)}
                      </span>
                      <span className={`text-[15px] ${isBusiness ? 'text-white/55' : 'text-[#6B6B6B]'}`}>
                        MAD / mois
                      </span>
                    </div>
                    <p className={`text-[13px] leading-snug min-h-[38px] mb-6 ${isBusiness ? 'text-white/55' : 'text-[#6B6B6B]'}`}>
                      {subPriceLine(p)}
                    </p>

                    {/* Bonus annuel — éditorial : séparateur + kicker + ligne icône·texte */}
                    <div className="mb-6">
                      <div className={`h-px w-full mb-4 ${
                        isEssentiel ? 'bg-[#E5E7EB]' :
                        isBusiness ? 'bg-white/15' :
                        'bg-gradient-to-r from-transparent via-[#E5CD9C] to-transparent'
                      }`} aria-hidden="true" />
                      <p className={`text-[10px] tracking-[0.18em] uppercase font-semibold mb-3 ${
                        isEssentiel ? 'text-[#9B9B9B]' :
                        isBusiness ? 'text-white/55' :
                        'text-[#9B8048]'
                      }`}>
                        Offert en annuel
                      </p>
                      <div className="flex items-start gap-2.5 min-h-[44px]">
                        <span className={`flex-shrink-0 mt-0.5 ${
                          isSignature ? 'text-[#9B8048]' : 'text-[#C84B31]'
                        }`}>
                          <Gift size={16} />
                        </span>
                        <span className={`text-[14px] leading-snug ${
                          isBusiness ? 'text-white/85' : 'text-[#111828]/90'
                        }`}>
                          {p.bonusAnnuel}
                        </span>
                      </div>
                    </div>

                    {/* Spacer pour pousser CTA en bas si l'ensemble laisse du jeu */}
                    <div className="flex-1" aria-hidden="true" />

                    {/* CTA */}
                    <Link
                      href="/demo"
                      className={`btn-arrow inline-flex w-full items-center justify-center gap-2.5 px-6 py-4 rounded-full text-[15px] font-semibold transition-all duration-200 ${
                        isBusiness
                          ? 'bg-[#C84B31] text-white hover:bg-[#A83A24] hover:shadow-lg hover:shadow-[#C84B31]/30'
                          : isSignature
                          ? 'bg-transparent text-[#9B8048] border-[1.5px] border-[#9B8048] hover:bg-gradient-to-br hover:from-[#9B8048] hover:to-[#C9A96E] hover:text-white hover:border-transparent'
                          : 'bg-transparent text-[#111828] border-[1.5px] border-[#111828] hover:bg-[#111828] hover:text-white'
                      }`}
                    >
                      Demander une démo
                      <Arrow size={18} />
                    </Link>

                    {/* Toggle détails */}
                    <button
                      onClick={() => setOpenDetails((s) => ({ ...s, [p.id]: !s[p.id] }))}
                      className={`mt-4 inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl text-sm font-medium transition-colors relative group ${
                        isEssentiel ? 'text-[#111828]' :
                        isBusiness ? 'text-white' :
                        'text-[#9B8048]'
                      }`}
                      aria-expanded={isOpen}
                    >
                      <span>{isOpen ? 'Masquer les détails' : 'Voir les détails'}</span>
                      <span className={`transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}>
                        <Chev />
                      </span>
                      <span className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[30%] group-hover:w-[60%] transition-all duration-300 h-px bg-current opacity-30 group-hover:opacity-70" />
                    </button>

                    {/* Détails (features) */}
                    <div
                      className="overflow-hidden transition-[max-height] duration-500 ease-out"
                      style={{ maxHeight: isOpen ? '1400px' : '0px' }}
                    >
                      <div className={`mt-6 mb-6 h-px ${
                        isEssentiel ? 'bg-[#E5E7EB]' :
                        isBusiness ? 'bg-white/10' :
                        'bg-gradient-to-r from-transparent via-[#E5CD9C] to-transparent'
                      }`} />
                      <p className={`text-[11px] tracking-[0.18em] uppercase font-semibold mb-4 ${
                        isEssentiel ? 'text-[#6B6B6B]' :
                        isBusiness ? 'text-white/50' :
                        'text-[#9B8048]'
                      }`}>
                        Tout ce qui est inclus
                      </p>
                      <ul className="flex flex-col gap-3.5 pb-1">
                        {p.features.map((f, i) => (
                          <li key={i} className={`flex items-start gap-2.5 text-sm leading-snug ${
                            f[0] === 'check' ? 'font-semibold' : ''
                          } ${isBusiness ? 'text-white/90' : ''}`}>
                            <span className={`flex-shrink-0 mt-0.5 ${
                              isSignature ? 'text-[#9B8048]' : 'text-[#C84B31]'
                            }`}>
                              {f[0] === 'check' ? <Check /> : <Plus />}
                            </span>
                            <span>{f[1]}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════
          BANNIÈRE — 1er mois offert (promesse commerciale forte)
      ═══════════════════════════════════ */}
      <section className="bg-[#F7F8FA] py-20 px-5 sm:px-8" aria-label="Premier mois offert">
        <div className="max-w-5xl mx-auto">
          <div className="reveal relative bg-white border border-[#E5E7EB] rounded-[28px] px-8 py-10 sm:px-14 sm:py-14 overflow-hidden">
            {/* Halo terra subtil en arrière-plan */}
            <div
              className="absolute -top-24 -right-24 w-72 h-72 pointer-events-none"
              style={{ background: 'radial-gradient(circle, rgba(200,75,49,0.10), transparent 70%)' }}
              aria-hidden="true"
            />
            <div className="relative grid grid-cols-1 md:grid-cols-[auto_1fr_auto] gap-7 md:gap-10 items-center">
              {/* Icône */}
              <div className="flex md:block justify-center">
                <div className="w-16 h-16 rounded-2xl bg-[#C84B31] text-white flex items-center justify-center shadow-lg shadow-[#C84B31]/25">
                  <Gift size={28} />
                </div>
              </div>

              {/* Titre */}
              <div className="text-center md:text-left">
                <p className="text-[#C84B31] text-xs font-bold uppercase tracking-[0.18em] mb-2.5">
                  Notre engagement
                </p>
                <h3 className="font-playfair font-bold text-[28px] sm:text-[36px] text-[#111828] leading-[1.15]">
                  1<sup className="text-[0.5em] -top-[0.6em] relative font-bold">er</sup> mois offert sur tous les packs
                </h3>
              </div>

              {/* CTA */}
              <div className="flex justify-center md:justify-end">
                <Link
                  href="/demo"
                  className="btn-arrow inline-flex items-center gap-2.5 px-7 py-4 rounded-full text-[15px] font-semibold bg-[#C84B31] text-white hover:bg-[#A83A24] hover:shadow-lg hover:shadow-[#C84B31]/30 transition-all whitespace-nowrap"
                >
                  En profiter
                  <Arrow size={16} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════
          CUSTOM — bloc navy "Sur devis"
      ═══════════════════════════════════ */}
      <section className="bg-white pb-20 pt-4 px-5 sm:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="reveal relative bg-[#111828] text-white rounded-[28px] p-8 sm:p-14 overflow-hidden">
            {/* Halo terracotta décoratif */}
            <div
              className="absolute -top-32 -right-32 w-96 h-96 pointer-events-none"
              style={{ background: 'radial-gradient(circle, rgba(200,75,49,0.25), transparent 70%)' }}
              aria-hidden="true"
            />
            <div className="relative grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-8 lg:gap-14 items-center">
              <div>
                <span className="inline-block px-3.5 py-1.5 rounded-full bg-white/8 border border-white/15 text-[11px] tracking-[0.18em] uppercase font-semibold mb-4">
                  Sur devis
                </span>
                <h3 className="font-playfair font-bold text-[32px] sm:text-[44px] leading-[1.05] tracking-tight mb-4">
                  Custom
                </h3>
                <p className="text-white/70 text-base leading-relaxed mb-7">
                  Tableat s&apos;adapte à n&apos;importe quelle organisation, n&apos;importe quel concept. On construit ensemble une solution sur mesure.
                </p>
                <Link
                  href="/contact"
                  className="btn-arrow inline-flex items-center gap-2.5 px-7 py-4 rounded-full bg-white text-[#111828] hover:bg-[#C84B31] hover:text-white text-[15px] font-semibold transition-colors"
                >
                  Parlons de votre projet
                  <Arrow />
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {CUSTOM_CASES.map((c, i) =>
                  c.highlight ? (
                    <Link
                      key={i}
                      href="/contact"
                      className="tarif-custom-highlight px-4 py-4 rounded-2xl text-sm font-medium text-white flex items-center justify-between gap-2 transition-colors"
                      style={{
                        background: 'linear-gradient(135deg, rgba(200,75,49,0.18), rgba(200,75,49,0.08))',
                        border: '1px solid rgba(200,75,49,0.45)',
                        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.04)',
                      }}
                    >
                      <span>{c.label}</span>
                      <span className="flex-shrink-0 text-white/80">
                        <Arrow size={14} />
                      </span>
                    </Link>
                  ) : (
                    <div
                      key={i}
                      className="px-4 py-4 rounded-2xl bg-white/5 border border-white/8 text-sm leading-snug hover:bg-white/8 hover:border-[#C84B31]/30 transition-colors"
                    >
                      {c.label}
                    </div>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════
          ADD-ONS — liste menu-style
      ═══════════════════════════════════ */}
      <section className="bg-[#F7F8FA] py-24 px-5 sm:px-8" aria-label="Add-ons">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <p className="reveal text-[#C84B31] text-xs font-bold uppercase tracking-widest mb-3">
              Add-ons
            </p>
            <h2 className="reveal delay-100 font-playfair text-3xl sm:text-5xl font-bold text-[#111828] tracking-tight leading-[1.05]">
              Pour aller <em className="text-[#C84B31] italic font-medium">plus loin</em>
            </h2>
            <p className="reveal delay-200 mt-4 text-[#99A1AF] text-base max-w-xl mx-auto">
              Disponibles en complément de n&apos;importe quel pack.
            </p>
          </div>

          <div className="reveal delay-300 bg-white rounded-3xl overflow-hidden border border-[#E5E7EB] shadow-sm">
            {ADDONS.map((a, i) => (
              <div
                key={i}
                className="group relative grid grid-cols-[44px_1fr_auto] sm:grid-cols-[44px_1fr_auto] items-center gap-4 sm:gap-6 px-5 sm:px-8 py-5 sm:py-6 border-b border-dashed border-[#E5E7EB] last:border-b-0 hover:bg-[#F7F8FA] transition-colors"
              >
                <span className="absolute left-0 top-0 bottom-0 w-0 group-hover:w-1 bg-[#C84B31] transition-all duration-200" aria-hidden="true" />
                <div className="w-11 h-11 rounded-xl bg-[#F7F8FA] border border-[#E5E7EB] flex items-center justify-center text-[#C84B31] flex-shrink-0 group-hover:bg-[#C84B31] group-hover:text-white group-hover:border-[#C84B31] transition-colors">
                  {addonIcon(a.icon)}
                </div>
                <div className="min-w-0">
                  <h4 className="font-playfair font-bold text-[17px] sm:text-[19px] text-[#111828] tracking-tight leading-snug">
                    {a.title}
                  </h4>
                  <p className="text-[13px] sm:text-[14px] text-[#6B6B6B] mt-0.5 leading-snug">
                    {a.desc}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="font-fraunces font-medium text-[18px] sm:text-[20px] text-[#111828] leading-tight tracking-[-0.01em] tnum whitespace-nowrap">
                    {a.price}
                  </p>
                  <p className="text-[11px] text-[#9B9B9B] mt-1 whitespace-nowrap">
                    {a.pnote}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════
          COMPARE TABLE — Desktop accordion + Mobile tabs accordion
      ═══════════════════════════════════ */}
      <section className="bg-white py-24 px-5 sm:px-8" aria-label="Comparaison">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <p className="reveal text-[#C84B31] text-xs font-bold uppercase tracking-widest mb-3">
              Comparaison
            </p>
            <h2 className="reveal delay-100 font-playfair text-3xl sm:text-5xl font-bold text-[#111828] tracking-tight leading-[1.05]">
              Ce qui est inclus dans <em className="text-[#C84B31] italic font-medium">chaque pack</em>
            </h2>
            <p className="reveal delay-200 mt-4 text-[#99A1AF] text-base max-w-xl mx-auto">
              Cliquez sur une catégorie pour voir le détail.
            </p>
          </div>

          {/* Desktop ≥ 768px : accordion exclusif */}
          <div className="reveal delay-200 hidden md:block bg-[#F7F8FA] rounded-3xl overflow-hidden border border-[#E5E7EB]">
            {/* Header */}
            <div className="grid grid-cols-[1.6fr_1fr_1.1fr_1fr] gap-4 px-8 py-7 items-end bg-white border-b border-[#E5E7EB]">
              <div className="text-sm text-[#6B6B6B] font-medium">Fonctionnalité</div>
              <div className="text-center px-2 py-3 rounded-2xl">
                <div className="font-playfair font-bold text-[18px] text-[#111828] tracking-[-0.01em]">Essentiel</div>
                <div className="text-[13px] text-[#6B6B6B] mt-0.5 tnum">{fmt(PLANS[0].monthly)} MAD/mois</div>
              </div>
              <div className="text-center px-2 py-3 rounded-2xl bg-[#111828] text-white">
                <div className="font-playfair font-bold text-[18px] text-white tracking-[-0.01em]">Business</div>
                <div className="text-[13px] text-white/65 mt-0.5 tnum">{fmt(PLANS[1].monthly)} MAD/mois</div>
              </div>
              <div className="text-center px-2 py-3 rounded-2xl">
                <div className="font-playfair font-bold text-[18px] text-[#111828] tracking-[-0.01em] tarif-pack-name-gold">Signature</div>
                <div className="text-[13px] text-[#6B6B6B] mt-0.5 tnum">{fmt(PLANS[2].monthly)} MAD/mois</div>
              </div>
            </div>

            {/* Body — accordion exclusif */}
            <div>
              {COMPARE.map((s, sIdx) => {
                const isOpen = openSection === sIdx
                return (
                  <div
                    key={sIdx}
                    className={`border-t border-[#E5E7EB] first:border-t-0 ${isOpen ? 'bg-white' : ''}`}
                  >
                    <button
                      onClick={() => setOpenSection(isOpen ? null : sIdx)}
                      className="w-full px-8 py-5 flex items-center justify-between gap-3 text-left hover:bg-white transition-colors"
                      aria-expanded={isOpen}
                    >
                      <span className="text-[12px] tracking-[0.15em] uppercase text-[#C84B31] font-bold">
                        {s.category}
                      </span>
                      <span className={`flex-shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180 text-[#C84B31]' : 'text-[#6B6B6B]'}`}>
                        <Chev />
                      </span>
                    </button>
                    <div
                      className="overflow-hidden transition-[max-height] duration-150 ease-out"
                      style={{ maxHeight: isOpen ? '2000px' : '0px' }}
                    >
                      <div className="pb-3">
                        {s.rows.map((r, rIdx) => (
                          <div
                            key={rIdx}
                            className="grid grid-cols-[1.6fr_1fr_1.1fr_1fr] gap-4 px-8 py-3.5 items-center hover:bg-[#F7F8FA] transition-colors"
                          >
                            <div className="text-sm text-[#111828]">{r[0]}</div>
                            <div className="text-center text-sm">
                              <CompareCell value={r[1]} />
                            </div>
                            <div className="text-center text-sm bg-[#111828]/[0.04] -mx-2 px-2 py-1.5 rounded">
                              <CompareCell value={r[2]} />
                            </div>
                            <div className="text-center text-sm">
                              <CompareCell value={r[3]} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Mobile < 768px : tabs + accordion */}
          <div className="reveal delay-200 md:hidden bg-[#F7F8FA] rounded-3xl overflow-hidden border border-[#E5E7EB]">
            <div className="sticky top-0 z-10 grid grid-cols-3 gap-1.5 p-2.5 bg-white border-b border-[#E5E7EB]">
              {PLANS.map((p, idx) => {
                const isActive = mobilePackIdx === idx
                const isEssentielTab = p.id === 'essentiel'
                const isBusinessTab = p.id === 'business'
                const isSignatureTab = p.id === 'signature'

                const activeBg = isEssentielTab
                  ? 'bg-[#F7F8FA] border border-[#111828]'
                  : isBusinessTab
                  ? 'bg-[#111828]'
                  : 'bg-gradient-to-br from-[#9B8048] to-[#C9A96E]'

                const activeText = isBusinessTab || isSignatureTab ? 'text-white' : 'text-[#111828]'
                const activeSub = isBusinessTab ? 'text-white/70' : isSignatureTab ? 'text-white/85' : 'text-[#6B6B6B]'

                return (
                  <button
                    key={p.id}
                    onClick={() => setMobilePackIdx(idx)}
                    className={`px-2 py-3 rounded-xl text-center transition-colors ${
                      isActive ? activeBg : 'bg-transparent'
                    }`}
                  >
                    <span className={`block font-playfair font-bold text-sm tracking-tight ${
                      isActive ? activeText : isSignatureTab ? 'text-[#9B8048]' : 'text-[#111828]'
                    }`}>
                      {p.name}
                    </span>
                    <span className={`block text-[11px] mt-0.5 tnum ${
                      isActive ? activeSub : 'text-[#6B6B6B]'
                    }`}>
                      {fmt(p.monthly)} MAD
                    </span>
                  </button>
                )
              })}
            </div>

            <div>
              {COMPARE.map((s, sIdx) => {
                const isOpen = openSection === sIdx
                return (
                  <div
                    key={sIdx}
                    className={`border-b border-[#E5E7EB] last:border-b-0 ${isOpen ? 'bg-white' : ''}`}
                  >
                    <button
                      onClick={() => setOpenSection(isOpen ? null : sIdx)}
                      className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-white transition-colors"
                      aria-expanded={isOpen}
                    >
                      <span className="text-[13px] tracking-[0.12em] uppercase text-[#C84B31] font-bold">
                        {s.category}
                      </span>
                      <span className={`flex-shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180 text-[#C84B31]' : 'text-[#6B6B6B]'}`}>
                        <Chev />
                      </span>
                    </button>
                    <div
                      className="overflow-hidden transition-[max-height] duration-150 ease-out"
                      style={{ maxHeight: isOpen ? '1500px' : '0px' }}
                    >
                      <div className="pb-3 pt-1">
                        {s.rows.map((r, rIdx) => {
                          const v = r[mobilePackIdx + 1]
                          const label = r[0]
                          const isString = typeof v === 'string'
                          const isOffered = v === 'Offert'

                          if (v === true || isString) {
                            return (
                              <div
                                key={rIdx}
                                className={`grid items-center gap-3.5 px-5 py-3 ${isString ? 'grid-cols-[28px_1fr_auto]' : 'grid-cols-[28px_1fr]'}`}
                              >
                                <div className="w-7 h-7 rounded-full bg-[#C84B31] text-white flex items-center justify-center flex-shrink-0">
                                  <Check size={14} />
                                </div>
                                <div className="text-[14px] leading-snug text-[#111828]">{label}</div>
                                {isString && (
                                  <div className={`text-[13px] font-semibold px-3 py-1 rounded-full whitespace-nowrap ${
                                    isOffered
                                      ? 'bg-[#C84B31] text-white border border-[#C84B31]'
                                      : 'bg-[#F7F8FA] text-[#111828] border border-[#E5E7EB]'
                                  }`}>
                                    {v}
                                  </div>
                                )}
                              </div>
                            )
                          }
                          return (
                            <div key={rIdx} className="grid grid-cols-[28px_1fr] items-center gap-3.5 px-5 py-3">
                              <div className="w-7 h-7 rounded-full bg-[#E5E7EB] text-[#9B9B9B] flex items-center justify-center flex-shrink-0">
                                <X size={12} />
                              </div>
                              <div className="text-[14px] leading-snug text-[#9B9B9B]">{label}</div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════
          FAQ
      ═══════════════════════════════════ */}
      <section className="bg-[#F7F8FA] py-24 px-5 sm:px-8" aria-label="Questions fréquentes">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <p className="reveal text-[#C84B31] text-xs font-bold uppercase tracking-widest mb-3">
              FAQ
            </p>
            <h2 className="reveal delay-100 font-playfair text-3xl sm:text-5xl font-bold text-[#111828] tracking-tight leading-[1.05]">
              Questions sur la <em className="text-[#C84B31] italic font-medium">facturation</em>
            </h2>
            <p className="reveal delay-200 mt-4 text-[#99A1AF] text-base">
              Une autre question ?{' '}
              <a href="mailto:contact@tableat.ma" className="text-[#C84B31] hover:underline">
                Écrivez-nous
              </a>
            </p>
          </div>

          <div className="reveal delay-300 flex flex-col gap-3">
            {FAQS.map((faq, i) => {
              const isOpen = openFAQ === i
              return (
                <div
                  key={i}
                  className={`rounded-2xl overflow-hidden transition-colors border border-[#E5E7EB] ${
                    isOpen ? 'bg-white shadow-sm' : 'bg-white hover:bg-[#FAFBFC]'
                  }`}
                >
                  <button
                    onClick={() => setOpenFAQ(isOpen ? null : i)}
                    className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left"
                    aria-expanded={isOpen}
                  >
                    <span className="text-base font-semibold text-[#111828] leading-snug">{faq.q}</span>
                    <span className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 ${
                      isOpen
                        ? 'bg-[#C84B31] text-white border border-[#C84B31] rotate-45'
                        : 'bg-[#F7F8FA] text-[#6B6B6B] border border-[#E5E7EB]'
                    }`}>
                      <Plus />
                    </span>
                  </button>
                  <div
                    className="overflow-hidden transition-[max-height] duration-300 ease-out"
                    style={{ maxHeight: isOpen ? '300px' : '0px' }}
                  >
                    <p className="px-6 pb-5 text-[15px] text-[#6B6B6B] leading-relaxed">
                      {faq.a}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>
    </>
  )
}

/* ─── Cellule comparison desktop ─── */
function CompareCell({ value }: { value: CompareValue }) {
  if (value === true) {
    return (
      <span className="inline-flex items-center justify-center w-6 h-6 text-[#C84B31]">
        <Check size={16} />
      </span>
    )
  }
  if (value === false) {
    return (
      <span className="inline-flex items-center justify-center w-6 h-6 text-[#DCD9D2]">
        <X size={14} />
      </span>
    )
  }
  return <span className="font-semibold text-[#111828]">{value}</span>
}
