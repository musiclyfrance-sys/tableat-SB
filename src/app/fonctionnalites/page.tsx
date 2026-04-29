import type { Metadata } from 'next'
import Link from 'next/link'
import Navbar from '@/components/landing/Navbar'
import Footer from '@/components/landing/Footer'
import ScrollRevealInit from '@/components/landing/ScrollRevealInit'

export const metadata: Metadata = {
  title: 'Fonctionnalités · Tableat, QR & Paiement à Table au Maroc',
  description:
    'Découvrez toutes les fonctionnalités de Tableat : menu QR trilingue, commandes en cuisine, paiement en ligne ou cash, dashboard gérant en temps réel, analytics et rapports de caisse.',
  alternates: { canonical: 'https://tableat.ma/fonctionnalites' },
}

/* ─── SVG icon components ─────────────────────────── */

function IconQR() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <path d="M14 14h1v1h-1zM17 14h1v1h-1zM20 14h1v1h-1zM14 17h1v1h-1zM17 17h4v4h-4z" strokeWidth={0} fill="currentColor" />
    </svg>
  )
}

function IconGlobe() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M3.6 9h16.8M3.6 15h16.8M12 3a15 15 0 010 18M12 3a15 15 0 000 18" />
    </svg>
  )
}

function IconPhoto() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="8.5" cy="10.5" r="1.5" />
      <path d="M21 15l-5-5L5 19" />
    </svg>
  )
}

function IconClipboard() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" />
      <rect x="9" y="3" width="6" height="4" rx="1" />
      <path d="M9 12h6M9 16h4" />
    </svg>
  )
}

function IconCreditCard() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="M2 10h20M6 15h2M10 15h4" />
    </svg>
  )
}

function IconCash() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="7" width="20" height="14" rx="2" />
      <path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2" />
      <circle cx="12" cy="14" r="2" />
    </svg>
  )
}

function IconBell() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 10-12 0v3.159c0 .538-.214 1.055-.595 1.436L4 17h5" />
      <path d="M13.73 21a2 2 0 01-3.46 0" />
    </svg>
  )
}

function IconStar() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  )
}

function IconMap() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
      <line x1="9" y1="3" x2="9" y2="18" />
      <line x1="15" y1="6" x2="15" y2="21" />
    </svg>
  )
}

function IconLightning() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
    </svg>
  )
}

function IconPencil() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  )
}

function IconBuilding() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 21V7l9-4 9 4v14" />
      <path d="M9 21V12h6v9" />
      <path d="M9 7h.01M15 7h.01M9 11h.01M15 11h.01" />
    </svg>
  )
}

function IconChat() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
    </svg>
  )
}

function IconList() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="8" y1="6" x2="21" y2="6" />
      <line x1="8" y1="12" x2="21" y2="12" />
      <line x1="8" y1="18" x2="21" y2="18" />
      <line x1="3" y1="6" x2="3.01" y2="6" />
      <line x1="3" y1="12" x2="3.01" y2="12" />
      <line x1="3" y1="18" x2="3.01" y2="18" />
    </svg>
  )
}

function IconNote() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  )
}

function IconCheck() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}

function IconTablet() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="2" width="16" height="20" rx="2" ry="2" />
      <line x1="12" y1="18" x2="12.01" y2="18" />
    </svg>
  )
}

function IconBarChart() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
      <line x1="2" y1="20" x2="22" y2="20" />
    </svg>
  )
}

function IconCalendar() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  )
}

function IconTrendingUp() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
      <polyline points="17 6 23 6 23 12" />
    </svg>
  )
}

function IconDownload() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  )
}

function IconShoppingBag() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <path d="M16 10a4 4 0 01-8 0" />
    </svg>
  )
}

function IconRefresh() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="23 4 23 10 17 10" />
      <polyline points="1 20 1 14 7 14" />
      <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
    </svg>
  )
}

function IconMail() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 7l9 6 9-6" />
    </svg>
  )
}

function IconUsers() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
    </svg>
  )
}

/* ─── Data ────────────────────────────────────────── */

const clientFeatures = [
  {
    Icon: IconQR,
    title: 'Menu QR sans app',
    desc: 'Plats organisés par catégories, avec descriptions, accompagnements et suppléments.',
  },
  {
    Icon: IconPhoto,
    title: 'Photos HD',
    desc: 'Chaque plat avec sa photo pour aider le choix',
  },
  {
    Icon: IconClipboard,
    title: 'Commande directe',
    desc: 'Votre client commande depuis la table et suit l\'état de sa préparation en direct.',
  },
  {
    Icon: IconCreditCard,
    title: 'Paiement en ligne',
    desc: 'CB, Apple Pay, Google Pay, sans attendre l\'addition',
  },
  {
    Icon: IconCash,
    title: 'Option cash',
    desc: 'Si le client préfère payer en espèces, votre serveur reçoit une alerte',
  },
  {
    Icon: IconBell,
    title: 'Appel serveur',
    desc: 'Un bouton pour appeler un serveur si besoin, discret et efficace',
  },
  {
    Icon: IconStar,
    title: 'Note post-repas',
    desc: 'Le client peut laisser un avis en fin de repas pour vos records',
  },
  {
    Icon: IconMail,
    title: 'Reçu par e-mail',
    desc: 'Reçoit son ticket de caisse automatiquement par e-mail après le paiement.',
  },
]

const managerFeatures = [
  {
    Icon: IconMap,
    title: 'Plan de salle en direct',
    desc: 'Statut de chaque table affiché en couleur, libre, occupée, en attente de paiement.',
  },
  {
    Icon: IconLightning,
    title: 'Alertes instantanées',
    desc: 'Paiements cash, appels serveur, nouvelles commandes, vous êtes averti en temps réel.',
  },
  {
    Icon: IconPencil,
    title: 'Gestion menu live',
    desc: 'Désactivez ou modifiez un plat en quelques secondes depuis votre téléphone.',
  },
  {
    Icon: IconUsers,
    title: 'Attribution des serveurs',
    desc: 'Attribuez chaque table à un serveur dédié pour un service mieux organisé.',
  },
]

const kitchenFeatures = [
  {
    Icon: IconList,
    title: 'File de préparation',
    desc: 'Commandes en temps réel avec leur statut clair, et les notes spéciales du client ("sans harissa", "bien cuit") affichées directement sous chaque plat.',
  },
  {
    Icon: IconCheck,
    title: 'Confirmation cuisine',
    desc: 'La cuisine marque le plat "prêt" et le serveur reçoit l\'alerte immédiatement.',
  },
  {
    Icon: IconBell,
    title: 'Notifications serveur',
    desc: 'Plat prêt à amener, cash à encaisser, addition à clôturer : votre serveur reçoit toutes les alertes sur son téléphone.',
  },
  {
    Icon: IconChat,
    title: 'Bouton appel client',
    desc: 'Quand un client appelle depuis sa table, le serveur reçoit la notification immédiatement et peut répondre sans avoir à courir dans tous les sens.',
  },
]

const analyticsFeatures = [
  {
    Icon: IconBarChart,
    title: 'Rapport de caisse quotidien',
    desc: 'CA, commandes, répartition carte/cash, tout en un coup d\'œil chaque soir.',
  },
  {
    Icon: IconCalendar,
    title: 'Analyse par période',
    desc: 'Consultez vos chiffres sur n\'importe quelle période : hier, une semaine, un mois ou plus, selon vos besoins.',
  },
  {
    Icon: IconStar,
    title: 'Top plats',
    desc: 'Identifiez quels plats se vendent le mieux et à quelle heure de la journée.',
  },
  {
    Icon: IconDownload,
    title: 'Export PDF / Excel',
    desc: 'Envoyez vos données à votre comptable en un clic, dans le format qu\'il préfère.',
  },
  {
    Icon: IconShoppingBag,
    title: 'Panier moyen',
    desc: 'Suivez l\'évolution de vos performances et ajustez votre offre en conséquence.',
  },
  {
    Icon: IconTrendingUp,
    title: 'Comparaison de périodes',
    desc: 'Comparez n\'importe quelle période à une autre pour mesurer vos progrès et ajuster votre stratégie.',
  },
]

/* ─── Page ────────────────────────────────────────── */

export default function FonctionnalitesPage() {
  return (
    <>
      <ScrollRevealInit />
      <Navbar />

      <main>
        {/* ── 1. Hero ──────────────────────────────── */}
        <section className="bg-pearl pt-28 pb-20 px-6">
          <div className="max-w-3xl mx-auto text-center">
            <span className="reveal inline-block text-sm font-semibold tracking-widest uppercase text-terra mb-4">
              Fonctionnalités
            </span>
            <h1 className="reveal font-playfair text-4xl md:text-5xl lg:text-6xl font-bold text-night leading-tight mt-2 mb-6" data-delay="100">
              Tout ce que Tableat fait pour votre restaurant
            </h1>
            <p className="reveal text-lg md:text-xl text-gray-brand leading-relaxed mb-10" data-delay="200">
              Du menu digital sur votre table jusqu'à l'export comptable du soir.
              Tableat organise toutes les opérations à votre place.
            </p>
            <div className="reveal" data-delay="300">
              <Link
                href="/demo"
                className="btn-terra inline-flex items-center gap-2 px-8 py-4 rounded-xl text-base font-semibold"
              >
                Demander une démo
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </Link>
            </div>
          </div>
        </section>

        {/* ── 2. Expérience client ─────────────────── */}
        <section className="bg-white py-24 px-6">
          <div className="max-w-6xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-16 items-start">
              {/* Left: heading */}
              <div className="lg:sticky lg:top-28">
                <p className="reveal text-sm font-semibold tracking-widest uppercase text-terra mb-4">
                  Pour vos clients
                </p>
                <h2 className="reveal font-playfair text-3xl md:text-4xl font-bold text-night leading-snug mb-6" data-delay="100">
                  Ce que vit votre client
                </h2>
                <p className="reveal text-gray-brand text-lg leading-relaxed" data-delay="200">
                  En quelques taps, votre client voit le menu, commande, et paye en carte ou espèces. Il donne un avis en ligne sur votre restaurant et reçoit le reçu par e-mail.
                </p>
              </div>

              {/* Right: icon grid */}
              <div className="grid sm:grid-cols-2 gap-5">
                {clientFeatures.map(({ Icon, title, desc }, i) => (
                  <div
                    key={title}
                    className="reveal card-lift bg-pearl rounded-2xl p-5 border border-black/5"
                    data-delay={String(100 + i * 80)}
                  >
                    <div className="w-10 h-10 rounded-xl bg-terra/10 text-terra flex items-center justify-center mb-4">
                      <span className="w-5 h-5 block">
                        <Icon />
                      </span>
                    </div>
                    <h3 className="font-semibold text-night text-sm mb-1">{title}</h3>
                    <p className="text-gray-brand text-sm leading-relaxed">{desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── 3. Dashboard gérant ──────────────────── */}
        <section className="bg-pearl py-24 px-6">
          <div className="max-w-6xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-16 items-start">
              {/* Left: feature list */}
              <div className="order-2 lg:order-1 space-y-6">
                {managerFeatures.map(({ Icon, title, desc }, i) => (
                  <div
                    key={title}
                    className="reveal flex gap-4"
                    data-delay={String(100 + i * 100)}
                  >
                    <div className="shrink-0 w-10 h-10 rounded-xl bg-night text-white flex items-center justify-center">
                      <span className="w-5 h-5 block">
                        <Icon />
                      </span>
                    </div>
                    <div>
                      <h3 className="font-semibold text-night mb-1">{title}</h3>
                      <p className="text-gray-brand text-sm leading-relaxed">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Right: heading */}
              <div className="order-1 lg:order-2 lg:sticky lg:top-28">
                <p className="reveal text-sm font-semibold tracking-widest uppercase text-terra mb-4">
                  Pour le gérant
                </p>
                <h2 className="reveal font-playfair text-3xl md:text-4xl font-bold text-night leading-snug mb-6" data-delay="100">
                  Ce que vous voyez en temps réel
                </h2>
                <p className="reveal text-gray-brand text-lg leading-relaxed" data-delay="200">
                  Votre restaurant sous contrôle, depuis n'importe quel appareil. Chaque table, chaque commande, chaque alerte et sans vous déplacer.
                </p>

                {/* Dashboard visual */}
                <div className="reveal mt-10 bg-night rounded-2xl p-6 shadow-xl" data-delay="300">
                  <div className="flex items-center gap-2 mb-5">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
                    <div className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
                    <div className="w-2.5 h-2.5 rounded-full bg-green-400" />
                    <span className="ml-2 text-white/40 text-xs">Dashboard gérant</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 mb-4">
                    {[
                      { label: 'Table 1', status: 'Occupée', color: 'bg-terra/80' },
                      { label: 'Table 2', status: 'Libre', color: 'bg-green-500/70' },
                      { label: 'Table 3', status: 'Paiement', color: 'bg-yellow-400/80' },
                      { label: 'Table 4', status: 'Libre', color: 'bg-green-500/70' },
                      { label: 'Table 5', status: 'Occupée', color: 'bg-terra/80' },
                      { label: 'Table 6', status: 'Occupée', color: 'bg-terra/80' },
                    ].map((t) => (
                      <div key={t.label} className={`${t.color} rounded-lg p-2 text-center`}>
                        <p className="text-white text-xs font-semibold">{t.label}</p>
                        <p className="text-white/80 text-[10px]">{t.status}</p>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-white/10 pt-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-terra animate-pulse" />
                      <p className="text-white/70 text-xs">Table 3 · demande de paiement cash</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-pulse" />
                      <p className="text-white/70 text-xs">Table 1 · appel serveur</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── 4. Vue cuisine & serveur ─────────────── */}
        <section className="bg-white py-24 px-6">
          <div className="max-w-6xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-16 items-center">
              {/* Left: text */}
              <div>
                <p className="reveal text-sm font-semibold tracking-widest uppercase text-terra mb-4">
                  Pour la cuisine & le service
                </p>
                <h2 className="reveal font-playfair text-3xl md:text-4xl font-bold text-night leading-snug mb-6" data-delay="100">
                  La cuisine et le serveur, synchronisés en temps réel
                </h2>
                <p className="reveal text-gray-brand text-lg leading-relaxed mb-10" data-delay="200">
                  Dès qu'un client valide sa commande, elle apparaît instantanément en cuisine. Votre serveur reçoit chaque alerte sur son téléphone : plat prêt à amener, cash à encaisser, ou client qui appelle depuis sa table.
                </p>
                <div className="space-y-7">
                  {kitchenFeatures.map(({ Icon, title, desc }, i) => (
                    <div
                      key={title}
                      className="reveal flex gap-4"
                      data-delay={String(200 + i * 100)}
                    >
                      <div className="shrink-0 w-10 h-10 rounded-xl bg-terra/10 text-terra flex items-center justify-center">
                        <span className="w-5 h-5 block">
                          <Icon />
                        </span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-night mb-1">{title}</h3>
                        <p className="text-gray-brand text-sm leading-relaxed">{desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right: kitchen ticket visual */}
              <div className="reveal" data-delay="200">
                <div className="bg-night rounded-2xl p-6 shadow-xl max-w-sm mx-auto">
                  <div className="flex items-center justify-between mb-5">
                    <span className="text-white font-semibold text-sm">Vue cuisine</span>
                    <span className="text-white/40 text-xs">Table 5</span>
                  </div>

                  {/* Ticket items */}
                  {[
                    { name: 'Tajine poulet', qty: 2, status: 'En préparation', statusColor: 'text-yellow-400', note: '' },
                    { name: 'Couscous Royal', qty: 1, status: 'Nouvelle', statusColor: 'text-terra', note: 'Sans harissa' },
                    { name: 'Pastilla pigeon', qty: 1, status: 'Prête', statusColor: 'text-green-400', note: '' },
                  ].map((item, i) => (
                    <div key={i} className="border-t border-white/10 py-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-white text-sm font-medium">
                            <span className="text-white/50 mr-2">{item.qty}×</span>
                            {item.name}
                          </p>
                          {item.note && (
                            <p className="text-white/50 text-xs mt-0.5 italic">{item.note}</p>
                          )}
                        </div>
                        <span className={`text-xs font-semibold shrink-0 ${item.statusColor}`}>
                          {item.status}
                        </span>
                      </div>
                    </div>
                  ))}

                  <div className="mt-4 flex items-center gap-2 text-white/40">
                    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                    <span className="text-xs">Reçu il y a 4 min</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── 5. Analytics & Reporting ─────────────── */}
        <section className="bg-pearl py-24 px-6">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16">
              <p className="reveal text-sm font-semibold tracking-widest uppercase text-terra mb-4">
                Rapports & Analyses
              </p>
              <h2 className="reveal font-playfair text-3xl md:text-4xl font-bold text-night leading-snug mb-4" data-delay="100">
                Vos chiffres, chaque soir
              </h2>
              <p className="reveal text-gray-brand text-lg max-w-xl mx-auto" data-delay="200">
                Tableat calcule tout à votre place. Vous fermez le restaurant, le rapport est déjà prêt.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {analyticsFeatures.map(({ Icon, title, desc }, i) => (
                <div
                  key={title}
                  className="reveal card-lift bg-white rounded-2xl p-6 border border-black/5"
                  data-delay={String(100 + i * 80)}
                >
                  <div className="w-11 h-11 rounded-xl bg-night text-white flex items-center justify-center mb-5">
                    <span className="w-5 h-5 block">
                      <Icon />
                    </span>
                  </div>
                  <h3 className="font-semibold text-night mb-2">{title}</h3>
                  <p className="text-gray-brand text-sm leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── 6. Final CTA (terracotta — distinct du footer navy) ─────── */}
        <section className="bg-[#C84B31] py-24 px-6 relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
            <div className="absolute top-0 right-0 w-96 h-96 rounded-full bg-white opacity-[0.06] blur-3xl" />
          </div>
          <div className="max-w-3xl mx-auto text-center relative z-10">
            <h2 className="reveal font-playfair text-3xl md:text-4xl lg:text-5xl font-bold italic text-white leading-tight mb-6">
              Prêt à gérer votre restaurant autrement ?
            </h2>
            <p className="reveal text-white/85 text-lg mb-10" data-delay="100">
              Rejoignez les restaurants qui encaissent plus vite et qui servent mieux. 30 minutes de démo gratuites et sans engagement.
            </p>
            <div className="reveal flex flex-col sm:flex-row gap-4 justify-center" data-delay="200">
              <Link
                href="/demo"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-base font-semibold bg-white text-[#C84B31] hover:bg-[#FBE8E4] transition-all duration-200"
              >
                Demander une démo gratuite
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </Link>
              <Link
                href="/tarifs"
                className="btn-outline-white inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-base font-semibold"
              >
                Voir les tarifs
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  )
}
