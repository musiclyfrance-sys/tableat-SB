import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import Navbar from '@/components/landing/Navbar'
import Footer from '@/components/landing/Footer'
import DashboardTabs from '@/components/landing/DashboardTabs'
import TestimonialsSection from '@/components/landing/TestimonialsSection'
import FAQSection from '@/components/landing/FAQSection'
import ScrollRevealInit from '@/components/landing/ScrollRevealInit'
import CountUp from '@/components/landing/CountUp'

export const metadata: Metadata = {
  title: 'Tableat — Menu QR & Paiement à Table au Maroc',
  description:
    'Tableat digitalise votre restaurant : menu QR trilingue (FR/AR/EN), commandes depuis la table et paiement en 30 secondes. Sans application à télécharger. Disponible à Casablanca, Marrakech, Rabat, Agadir.',
  alternates: { canonical: 'https://tableat.ma' },
}

const STEPS = [
  {
    num: '01',
    title: 'Le client scanne',
    desc: "Le QR code est posé sur la table et un coup de caméra suffit. Le menu s'ouvre instantanément avec les photos et les détails de vos plats dans une interface fluide et intuitive.",
    image: '/visuals/le-client-scanne.jpg',
    imageAlt: 'Client scannant un QR code Tableat sur une table de restaurant',
    icon: 'M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.243m-4.243 0l-4.243-4.243M9.343 9.343L5.1 5.1m4.243 4.243L5.1 13.757M12 12l4.243 4.243m0 0l4.243-4.243',
  },
  {
    num: '02',
    title: 'Il commande',
    desc: "Il voit le menu avec les photos et détails des plats, choisit ses options, écrit ses notes (\"sans harissa\"), et valide. En 2 secondes, la commande est déjà affichée en cuisine.",
    image: '/visuals/il-commande.jpg',
    imageAlt: 'Écran de téléphone affichant le menu Tableat',
    icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01',
  },
  {
    num: '03',
    title: 'Il paye en 30 secondes',
    desc: "Carte, espèces ou TPE, chacun paye sa part ou l'addition entière, en 30 secondes chrono. Votre serveur n'a plus à courir dans tous les sens. Il sert mieux et plus vite.",
    image: '/visuals/il-paye-en-30-secondes.jpg',
    imageAlt: 'Page de paiement Tableat avec options carte et cash',
    icon: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z',
  },
]

const FEATURES_BLOCKS = [
  {
    eyebrow: 'Pour vos clients',
    title: 'Une expérience fluide et sans friction',
    desc: "Vos clients n'ont rien à installer. Ils scannent, voient un beau menu avec des vraies photos, commandent en français, en arabe ou en anglais, et paient comme ils veulent. Tout ça depuis leur téléphone, en moins d'une minute.",
    features: [
      { icon: '🌍', text: 'Menu trilingue FR / عر / EN' },
      { icon: '📸', text: 'Photos HD pour chaque plat' },
      { icon: '🔔', text: 'Appel serveur en un clic' },
      { icon: '💳', text: 'Partage d\'addition entre convives' },
    ],
    image: '/visuals/pour-vos-clients.jpg',
    imageAlt: 'Menu Tableat avec photos de tajines et couscous',
    flip: false,
  },
  {
    eyebrow: 'Pour votre équipe',
    title: 'Manager, serveur, cuisine : chacun a son écran',
    desc: "Votre manager voit le plan de salle en temps réel. Votre serveur reçoit les alertes instantanément, appel, cash à encaisser, plat prêt. La cuisine voit la file de préparation et avance commande par commande.",
    features: [
      { icon: '🗺️', text: 'Plan de salle avec statuts en direct' },
      { icon: '👨‍🍳', text: 'Vue cuisine dédiée avec file de prépa' },
      { icon: '🔔', text: 'Alertes serveur en temps réel' },
      { icon: '✏️', text: 'Menu modifiable en direct depuis le dashboard' },
    ],
    image: '/visuals/pour-votre-equipe.jpg',
    imageAlt: 'Dashboard manager, serveur et cuisine Tableat',
    flip: true,
  },
  {
    eyebrow: 'Pour vous, le gérant',
    title: 'Vos chiffres et données, sans rien calculer.',
    desc: "CA du jour, heures de pointe, plats les plus commandés, répartition carte/cash, filtrable par jour, semaine ou mois. Le rapport de caisse se génère tout seul chaque soir et exportable directement pour votre comptable.",
    features: [
      { icon: '📊', text: 'Analytics complets avec graphiques' },
      { icon: '📄', text: 'Rapport de caisse quotidien auto' },
      { icon: '📅', text: 'Filtrage par date, semaine, mois' },
      { icon: '📤', text: 'Export CSV/Excel pour votre comptable' },
    ],
    image: '/visuals/pour-vous-le-gerant.jpg',
    imageAlt: 'Analytics Tableat avec graphique CA et KPIs',
    flip: false,
  },
]

const PRICING_PLANS = [
  {
    name: 'Essentiel',
    price: '349',
    tagline: 'Pour les cafés et petits restaurants qui veulent démarrer.',
    sub: 'Tout ce qu\'il faut pour digitaliser votre service',
    features: [
      'QR code & menu digital trilingue (FR/AR/EN)',
      'Personnalisation menu illimitée',
      '3 vues (Manager · Serveur · Cuisine)',
      'Paiement Carte · Cash · TPE',
      'Partage d\'addition entre convives',
      'Comptabilité basique',
      'Analytics basiques · 30 derniers jours',
      'Setup en autonomie + support email',
    ],
    popular: false,
    cta: 'Demander une démo',
  },
  {
    name: 'Business',
    price: '899',
    tagline: 'Pour les restaurants qui veulent se développer.',
    sub: 'Transformez votre service en machine à revenus',
    features: [
      'Tout ce qu\'inclut Essentiel',
      'Bouton appel serveur depuis la table',
      'Assignation des serveurs par table',
      'Avis Google / TripAdvisor automatiques',
      'Coupons & codes promo personnalisés',
      'Comparaison de périodes',
      'Analytics avancés · 90 derniers jours',
      'Comptabilité avancée + répartition pourboires',
      'Support WhatsApp prioritaire 7j/7',
    ],
    popular: true,
    cta: 'Demander une démo',
  },
  {
    name: 'Signature',
    price: '1499',
    tagline: 'Pour les restaurants qui veulent tout maîtriser.',
    sub: 'Orchestrez votre établissement, dans les moindres détails',
    features: [
      'Tout ce qu\'inclut Business',
      'Suivi préparation des plats en temps réel',
      'Gestion de stock par plat (alertes rupture)',
      'Connexion Wi-Fi en un clic depuis le menu',
      'Insights IA & recommandations',
      'Analytics avancés · historique illimité',
      'Comptabilité complète + caisse (clôture & écarts)',
      'Installation & formation dans votre restaurant',
      'Account manager dédié + WhatsApp',
    ],
    popular: false,
    cta: 'Demander une démo',
  },
]

const SCHEMA_SOFTWARE = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "Tableat",
  "operatingSystem": "Web",
  "applicationCategory": "BusinessApplication",
  "url": "https://tableat.ma",
  "description": "Menu QR trilingue, commandes et paiement à table pour restaurants au Maroc. Sans application à télécharger.",
  "offers": {
    "@type": "AggregateOffer",
    "priceCurrency": "MAD",
    "lowPrice": "349",
    "highPrice": "1499",
    "offerCount": 3,
  },
  "areaServed": { "@type": "Country", "name": "Morocco" },
}

const SCHEMA_FAQ = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "Est-ce que mes clients doivent télécharger une application ?",
      "acceptedAnswer": { "@type": "Answer", "text": "Non. Vos clients scannent simplement le QR code avec l'appareil photo de leur téléphone. Aucune app à télécharger, aucun compte à créer." },
    },
    {
      "@type": "Question",
      "name": "Combien coûte Tableat ?",
      "acceptedAnswer": { "@type": "Answer", "text": "Tableat propose 3 plans : Essentiel à 349 MAD/mois, Business à 899 MAD/mois et Signature à 1499 MAD/mois. 1er mois offert sur tous les packs, sans engagement." },
    },
    {
      "@type": "Question",
      "name": "Est-ce que ça marche pour les paiements en espèces ?",
      "acceptedAnswer": { "@type": "Answer", "text": "Oui. Quand un client choisit de payer en espèces, votre serveur reçoit une alerte directement dans l'application." },
    },
    {
      "@type": "Question",
      "name": "Est-ce que Tableat marche pour les cafés et les brasseries ?",
      "acceptedAnswer": { "@type": "Answer", "text": "Oui, Tableat est conçu pour tous les types d'établissements : restaurants, cafés, brasseries, hôtel-restaurant. Si vous servez des clients à table au Maroc, Tableat s'adapte." },
    },
    {
      "@type": "Question",
      "name": "Comment fonctionne le rapport de caisse quotidien ?",
      "acceptedAnswer": { "@type": "Answer", "text": "Chaque soir, Tableat génère automatiquement un rapport de caisse complet avec le CA, le nombre de commandes, la répartition carte/cash, et la TVA pré-calculée." },
    },
  ],
}

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SCHEMA_SOFTWARE) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SCHEMA_FAQ) }} />
      <ScrollRevealInit />
      <Navbar />

      <main>
        {/* ═══════════════════════════════════
            HERO — Dark, impact immédiat
        ═══════════════════════════════════ */}
        <section
          className="relative bg-[#111828] flex flex-col justify-start lg:min-h-screen lg:justify-center overflow-hidden"
          aria-label="Présentation Tableat"
        >
          {/* Orbes décoratifs */}
          <div className="absolute top-1/4 right-0 w-96 h-96 rounded-full bg-[#C84B31] opacity-[0.06] blur-3xl pointer-events-none" aria-hidden="true" />
          <div className="absolute bottom-0 left-1/4 w-72 h-72 rounded-full bg-[#C84B31] opacity-[0.04] blur-3xl pointer-events-none" aria-hidden="true" />

          <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-28 pb-6 lg:pb-20">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-center">

              {/* Left — Copy */}
              <div>
                {/* Headline */}
                <h1 className="animate-fade-in delay-100 font-playfair text-5xl sm:text-6xl lg:text-7xl font-bold text-white leading-[1.04] tracking-tight mb-6">
                  Le QR code<br />
                  <em className="text-[#C84B31] not-italic">qui remplit l'addition.</em>
                </h1>

                {/* Sub */}
                <p className="animate-fade-in delay-200 text-white/55 text-lg leading-relaxed mb-10 max-w-md font-light">
                  Tableat connecte votre salle, votre cuisine et votre caisse dans un seul outil.
                  <strong className="text-white/80 font-medium"> Vos clients commandent et paient depuis leur téléphone, votre équipe reçoit les alertes en temps réel et vous encaissez plus vite.</strong>
                </p>

                {/* CTAs */}
                <div className="animate-fade-in delay-300 flex flex-col sm:flex-row gap-3 mb-12">
                  <Link
                    href="/demo"
                    className="btn-terra btn-arrow inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-sm font-semibold whitespace-nowrap"
                  >
                    Démo gratuite
                    <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                  </Link>
                  <Link
                    href="/fonctionnalites"
                    className="btn-outline-white inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-sm font-medium whitespace-nowrap"
                  >
                    Voir les fonctionnalités
                  </Link>
                </div>

                {/* Social proof : avatars + étoiles (sans texte "Restaurants en test") */}
                <div className="animate-fade-in delay-500 flex items-center gap-5 mt-6">
                  <div className="flex -space-x-2">
                    {['KB', 'NA', 'YM'].map((init) => (
                      <div
                        key={init}
                        className="w-8 h-8 rounded-full bg-[#C84B31] border-2 border-[#111828] flex items-center justify-center text-white text-[10px] font-bold"
                        aria-hidden="true"
                      >
                        {init}
                      </div>
                    ))}
                  </div>
                  <div className="h-4 w-px bg-white/15" aria-hidden="true" />
                  <div className="flex items-center gap-1.5">
                    {[...Array(5)].map((_, i) => (
                      <svg key={i} className="w-3.5 h-3.5 text-amber-400" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    ))}
                    <span className="text-white/55 text-xs ml-1 font-medium">5/5</span>
                  </div>
                </div>

              </div>

              {/* Right — Mockup téléphone (visible aussi sur mobile) */}
              <div className="flex justify-center items-center animate-fade-in delay-400 mt-2 lg:mt-0">
                <div className="relative animate-float-slow">
                  {/* Phone frame */}
                  <div className="relative w-[240px] sm:w-[260px] lg:w-[280px] bg-[#0d1420] rounded-[2.5rem] border border-white/10 shadow-[0_40px_80px_rgba(0,0,0,0.6)] overflow-hidden">
                    {/* Notch */}
                    <div className="absolute top-4 left-1/2 -translate-x-1/2 w-24 h-5 bg-[#0d1420] rounded-full z-20" />

                    {/* Screen content — Menu client (hauteur réduite sur mobile pour gagner de l'espace) */}
                    <div className="pt-12 pb-6 px-0 min-h-[480px] lg:min-h-[560px] bg-[#111828]">
                      {/* Header */}
                      <div className="px-5 pb-4 border-b border-white/[0.06]">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-white text-sm font-bold">Votre Restaurant</p>
                          <div className="flex gap-1">
                            {['🇫🇷','🇲🇦','🇬🇧'].map((flag) => (
                              <span key={flag} className="text-xs">{flag}</span>
                            ))}
                          </div>
                        </div>
                        <p className="text-[#99A1AF] text-[10px]">Table 4 · Karim</p>
                      </div>

                      {/* Category tabs */}
                      <div className="flex gap-2 px-5 pt-4 pb-3 overflow-x-auto scrollbar-none">
                        {['Entrées', 'Plats', 'Desserts', 'Boissons'].map((cat, i) => (
                          <span key={cat} className={`flex-shrink-0 px-3 py-1.5 rounded-full text-[10px] font-semibold ${i === 1 ? 'bg-[#C84B31] text-white' : 'bg-white/10 text-[#99A1AF]'}`}>
                            {cat}
                          </span>
                        ))}
                      </div>

                      {/* Menu items */}
                      <div className="flex flex-col px-5 gap-3">
                        {[
                          { name: 'Tajine Agneau Pruneaux', price: '145 MAD', tag: '🔥', new: true },
                          { name: 'Couscous Royal',         price: '165 MAD', tag: '🌿', new: false },
                          { name: 'Pastilla Poulet',        price: '95 MAD',  tag: '',   new: false },
                        ].map((item, i) => (
                          <div key={i} className="flex items-center gap-3 bg-white/[0.04] rounded-xl p-3">
                            <div className="w-12 h-12 rounded-xl bg-white/10 flex-shrink-0 flex items-center justify-center text-lg">
                              {i === 0 ? '🫕' : i === 1 ? '🍲' : '🥐'}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 mb-0.5">
                                <p className="text-white text-[11px] font-semibold leading-tight truncate">{item.name}</p>
                                {item.new && <span className="flex-shrink-0 bg-[#C84B31] text-white text-[8px] px-1.5 py-0.5 rounded font-bold">NEW</span>}
                              </div>
                              <p className="text-[#C84B31] text-xs font-bold">{item.price}</p>
                            </div>
                            <button className="w-7 h-7 bg-[#C84B31] rounded-lg flex items-center justify-center flex-shrink-0">
                              <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                              </svg>
                            </button>
                          </div>
                        ))}
                      </div>

                      {/* Cart bar */}
                      <div className="absolute bottom-0 left-0 right-0 px-5 pb-8 pt-4 bg-gradient-to-t from-[#111828] to-transparent">
                        <div className="bg-[#C84B31] rounded-2xl px-5 py-3.5 flex items-center justify-between">
                          <div>
                            <p className="text-white text-[10px] font-semibold">1 article sélectionné</p>
                            <p className="text-white/80 text-[10px]">145 MAD</p>
                          </div>
                          <p className="text-white text-xs font-bold">Voir le panier →</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Floating card — commande envoyée (poussée plus à droite sur mobile pour voir le téléphone) */}
                  <div className="absolute -right-10 sm:-right-8 lg:-right-8 top-1/4 bg-white rounded-2xl shadow-2xl px-3 py-2.5 sm:px-4 sm:py-3 w-32 sm:w-40 lg:w-44 animate-float">
                    <div className="flex items-center gap-2.5 mb-1.5">
                      <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
                        <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <p className="text-[#111828] text-[11px] font-bold">Commande envoyée</p>
                    </div>
                    <p className="text-[#99A1AF] text-[10px]">La cuisine s'en occupe 🍳</p>
                  </div>

                  {/* Floating card — paiement (poussée plus à gauche sur mobile pour voir le téléphone) */}
                  <div className="absolute -left-10 sm:-left-8 lg:-left-10 bottom-1/4 bg-white rounded-2xl shadow-2xl px-3 py-2.5 sm:px-4 sm:py-3 w-28 sm:w-36 lg:w-40" style={{ animationDelay: '2s' }}>
                    <p className="text-[#111828] text-[11px] font-bold mb-1">⚡ Paiement reçu</p>
                    <p className="text-[#C84B31] text-sm font-black">145 MAD</p>
                    <p className="text-[#99A1AF] text-[10px]">Carte · Table 4</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Scroll indicator MOBILE — juste sous le téléphone, espace équilibré */}
          <div className="lg:hidden mt-2 mb-12 flex flex-col items-center gap-2 animate-fade-in delay-800 relative">
            <span className="text-white/30 text-[10px] uppercase tracking-widest font-medium">Découvrir</span>
            <div className="w-5 h-8 rounded-full border border-white/20 flex items-start justify-center pt-1.5">
              <div className="w-1 h-2 bg-white/40 rounded-full animate-bounce" />
            </div>
          </div>

          {/* Scroll indicator DESKTOP — fixé en bas du hero */}
          <div className="hidden lg:flex absolute bottom-10 left-1/2 -translate-x-1/2 flex-col items-center gap-2 animate-fade-in delay-800">
            <span className="text-white/25 text-[10px] uppercase tracking-widest font-medium">Découvrir</span>
            <div className="w-5 h-8 rounded-full border border-white/20 flex items-start justify-center pt-1.5">
              <div className="w-1 h-2 bg-white/40 rounded-full animate-bounce" />
            </div>
          </div>
        </section>


        {/* ═══════════════════════════════════
            CHIFFRE CLÉ — Impact visuel
        ═══════════════════════════════════ */}
        <section className="py-24 px-5 sm:px-8 bg-white border-b border-[#F7F8FA]" aria-label="Pourquoi Tableat">
          <div className="max-w-5xl mx-auto text-center">
            <p className="reveal text-[#C84B31] text-xs font-bold uppercase tracking-widest mb-10">
              Pourquoi Tableat
            </p>
            <div className="reveal delay-100 grid grid-cols-1 sm:grid-cols-3 gap-10 mb-12">
              <div>
                <p className="mb-2">
                  <span className="font-[family-name:var(--font-inter)] font-black text-[#111828] text-4xl sm:text-5xl">
                    <CountUp end={30} duration={2600} />
                  </span>
                  <span className="font-playfair text-[#C84B31] text-4xl sm:text-5xl font-normal italic ml-2">secondes</span>
                </p>
                <p className="text-[#99A1AF] text-sm leading-relaxed max-w-xs mx-auto">Pour régler l'addition — carte ou espèces</p>
              </div>
              <div>
                <p className="mb-2">
                  <span className="font-[family-name:var(--font-inter)] font-black text-[#111828] text-4xl sm:text-5xl">
                    <CountUp end={2} duration={1200} />
                  </span>
                  <span className="font-playfair text-[#C84B31] text-4xl sm:text-5xl font-normal italic ml-2">secondes</span>
                </p>
                <p className="text-[#99A1AF] text-sm leading-relaxed max-w-xs mx-auto">Le temps que met votre cuisine à recevoir une commande</p>
              </div>
              <div>
                <p className="mb-2">
                  <span className="font-[family-name:var(--font-inter)] font-black text-[#111828] text-4xl sm:text-5xl">&lt;&nbsp;20</span>
                  <span className="font-playfair text-[#C84B31] text-4xl sm:text-5xl font-normal italic ml-2">min</span>
                </p>
                <p className="text-[#99A1AF] text-sm leading-relaxed max-w-xs mx-auto">Pour installer Tableat dans votre restaurant</p>
              </div>
            </div>
            <p className="reveal delay-200 text-[#99A1AF] text-base max-w-lg mx-auto leading-relaxed">
              Pas de machine à carte lente. Pas de serveur qui court pour rendre la monnaie.
              Pas d'attente qui agace. Vos clients partent satisfaits, et votre prochaine table s'installe plus vite.
            </p>
          </div>
        </section>


        {/* ═══════════════════════════════════
            COMMENT ÇA MARCHE — 3 étapes
        ═══════════════════════════════════ */}
        <section
          className="py-24 px-5 sm:px-8 bg-[#F7F8FA]"
          aria-label="Comment fonctionne Tableat"
          id="comment-ca-marche"
        >
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16">
              <p className="reveal text-[#C84B31] text-xs font-bold uppercase tracking-widest mb-3">
                Comment ça marche
              </p>
              <h2 className="reveal delay-100 font-playfair text-3xl sm:text-4xl lg:text-5xl font-bold text-[#111828] leading-tight">
                Simple pour le client.<br />
                <span className="text-[#99A1AF] font-normal italic">Puissant pour vous.</span>
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {STEPS.map((step, i) => (
                <div key={i} className="reveal" data-delay={`${i * 150}`}>
                  <div className="bg-white rounded-2xl p-8 h-full card-lift border border-[#F7F8FA] relative overflow-hidden">
                    {/* Number */}
                    <div className="absolute top-6 right-6 font-playfair text-6xl font-bold text-[#F7F8FA] leading-none select-none" aria-hidden="true">
                      {step.num}
                    </div>

                    {/* Icon */}
                    <div className="w-12 h-12 bg-[#FBE8E4] rounded-xl flex items-center justify-center mb-6 relative z-10">
                      <svg className="w-6 h-6 text-[#C84B31]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d={step.icon} />
                      </svg>
                    </div>

                    <h3 className="text-[#111828] text-xl font-bold mb-3 relative z-10">{step.title}</h3>
                    <p className="text-[#99A1AF] text-sm leading-relaxed mb-6 relative z-10">{step.desc}</p>

                    {/* Visual */}
                    <div className="rounded-xl overflow-hidden bg-[#F7F8FA] aspect-[4/3] relative">
                      <Image
                        src={step.image}
                        alt={step.imageAlt}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-12 text-center">
              <Link
                href="/a-propos"
                className="inline-flex items-center gap-2 text-[#C84B31] font-semibold text-sm hover:underline"
              >
                En savoir plus sur le fonctionnement
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </Link>
            </div>
          </div>
        </section>


        {/* ═══════════════════════════════════
            FONCTIONNALITÉS — 3 blocs
        ═══════════════════════════════════ */}
        <section className="py-24 bg-white" aria-label="Fonctionnalités Tableat">
          <div className="max-w-6xl mx-auto px-5 sm:px-8">
            <div className="text-center mb-20">
              <p className="reveal text-[#C84B31] text-xs font-bold uppercase tracking-widest mb-3">
                Fonctionnalités
              </p>
              <h2 className="reveal delay-100 font-playfair text-3xl sm:text-4xl lg:text-5xl font-bold text-[#111828] leading-tight">
                Tout ce dont votre restaurant a besoin.
              </h2>
            </div>

            <div className="flex flex-col gap-28">
              {FEATURES_BLOCKS.map((block, i) => (
                <div
                  key={i}
                  className={`grid grid-cols-1 lg:grid-cols-2 gap-12 items-center ${block.flip ? 'lg:[&>*:first-child]:order-2' : ''}`}
                >
                  {/* Text */}
                  <div className="reveal" data-delay="0">
                    <p className="text-[#C84B31] text-xs font-bold uppercase tracking-widest mb-3">{block.eyebrow}</p>
                    <h3 className="font-playfair text-2xl sm:text-3xl font-bold text-[#111828] leading-tight mb-5">
                      {block.title}
                    </h3>
                    <p className="text-[#99A1AF] text-base leading-relaxed mb-8">{block.desc}</p>

                    <ul className="flex flex-col gap-3.5 mb-8">
                      {block.features.map((f, fi) => (
                        <li key={fi} className="flex items-center gap-3">
                          <span className="text-xl flex-shrink-0">{f.icon}</span>
                          <span className="text-[#111828] text-sm font-medium">{f.text}</span>
                        </li>
                      ))}
                    </ul>

                    <Link
                      href="/fonctionnalites"
                      className="inline-flex items-center gap-2 text-[#C84B31] font-semibold text-sm hover:underline"
                    >
                      Voir toutes les fonctionnalités
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                      </svg>
                    </Link>
                  </div>

                  {/* Visual */}
                  <div className="reveal" data-delay="100">
                    <div className="rounded-2xl overflow-hidden aspect-[4/3] relative shadow-xl">
                      <Image
                        src={block.image}
                        alt={block.imageAlt}
                        fill
                        sizes="(max-width: 1024px) 100vw, 50vw"
                        className="object-cover"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>


        {/* ═══════════════════════════════════
            DASHBOARD MOCKUP — Interactive
        ═══════════════════════════════════ */}
        <section className="py-24 px-5 sm:px-8 bg-[#111828]" aria-label="Dashboard restaurant Tableat">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div>
                <p className="reveal text-[#C84B31] text-xs font-bold uppercase tracking-widest mb-3">
                  Le dashboard
                </p>
                <h2 className="reveal delay-100 font-playfair text-3xl sm:text-4xl font-bold text-white leading-tight mb-6">
                  Tout votre restaurant sur un seul écran.{' '}
                  <em className="text-[#C84B31]">En temps réel.</em>
                </h2>
                <p className="reveal delay-200 text-white/50 text-base leading-relaxed mb-8">
                  Plan de salle, commandes en cours, alertes serveur, file cuisine et analytics, tout est synchronisé en direct. Vous n'avez pas besoin de courir dans tous les sens pour savoir ce qui se passe.
                </p>

                <div className="reveal delay-300 flex flex-col gap-4">
                  {[
                    { icon: '⚡', label: 'Mise à jour instantanée', desc: 'Chaque commande, chaque paiement — en temps réel.' },
                    { icon: '📱', label: 'Sur téléphone ou tablette', desc: 'Adapté à tous les appareils de votre équipe.' },
                    { icon: '🔒', label: 'Accès sécurisé par rôle', desc: 'Manager, serveur, cuisine — chacun voit ce qu\'il doit voir.' },
                  ].map((item, i) => (
                    <div key={i} className="flex items-start gap-4 bg-white/[0.04] rounded-xl p-4 border border-white/[0.06]">
                      <span className="text-xl flex-shrink-0">{item.icon}</span>
                      <div>
                        <p className="text-white text-sm font-semibold mb-0.5">{item.label}</p>
                        <p className="text-white/40 text-xs">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="reveal" data-delay="200">
                <DashboardTabs />
              </div>
            </div>
          </div>
        </section>


        {/* ═══════════════════════════════════
            TESTIMONIALS
        ═══════════════════════════════════ */}
        <TestimonialsSection />


        {/* ═══════════════════════════════════
            TARIFS — Aperçu
        ═══════════════════════════════════ */}
        <section className="py-24 px-5 sm:px-8 bg-white" aria-label="Tarifs Tableat">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-14">
              <p className="reveal text-[#C84B31] text-xs font-bold uppercase tracking-widest mb-3">Tarifs</p>
              <h2 className="reveal delay-100 font-playfair text-3xl sm:text-4xl font-bold text-[#111828] leading-tight mb-4">
                Un prix clair. Pas de surprise.
              </h2>
              <p className="reveal delay-200 text-[#99A1AF] text-base max-w-md mx-auto">
                Choisissez le plan adapté à votre restaurant. Changez quand vous voulez.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch pt-6">
              {PRICING_PLANS.map((plan, i) => {
                const isEssentiel = plan.name === 'Essentiel'
                const isBusiness = plan.name === 'Business'
                const isSignature = plan.name === 'Signature'

                const cardClasses = isEssentiel
                  ? 'reveal relative rounded-[28px] flex flex-col bg-[#F7F8FA] border border-[#E5E7EB] text-[#111828] transition-transform duration-300'
                  : isBusiness
                  ? 'reveal relative rounded-[28px] flex flex-col bg-[#111828] text-white shadow-2xl shadow-[#111828]/30 transition-transform duration-300'
                  : 'reveal relative rounded-[28px] flex flex-col tarif-card-signature text-[#111828] transition-transform duration-300'

                return (
                  <div key={i} className={cardClasses} data-delay={`${i * 100}`}>
                    {isBusiness && (
                      <div className="tarif-bestseller-badge absolute -top-3.5 left-1/2 -translate-x-1/2 px-5 py-2 rounded-full text-white text-[11px] font-bold tracking-[0.2em] uppercase z-10 inline-flex items-center gap-2">
                        <span className="star text-sm leading-none">★</span>
                        Best seller
                      </div>
                    )}

                    <div className="pt-10 px-7 pb-9 sm:px-8 flex flex-col flex-1">
                      <h3 className={`font-playfair font-bold text-[30px] leading-[1.25] mb-2 ${isSignature ? 'text-[#9B8048]' : ''}`}>
                        {plan.name}
                      </h3>
                      <p className={`text-sm leading-snug min-h-[48px] mb-8 ${isBusiness ? 'text-white/60' : 'text-[#6B6B6B]'}`}>
                        {plan.tagline}
                      </p>

                      <div className="flex items-baseline gap-1.5 mb-3">
                        <span className="font-fraunces font-medium text-[56px] leading-none tracking-[-0.02em] tnum">
                          {plan.price}
                        </span>
                        <span className={`text-[15px] ${isBusiness ? 'text-white/55' : 'text-[#6B6B6B]'}`}>
                          MAD / mois
                        </span>
                      </div>
                      <p className={`text-[13px] leading-snug min-h-[40px] mb-6 ${isBusiness ? 'text-white/55' : 'text-[#6B6B6B]'}`}>
                        {plan.sub}
                      </p>

                      <ul className="flex flex-col gap-3 mb-8">
                        {plan.features.slice(0, 5).map((f, fi) => (
                          <li key={fi} className="flex items-start gap-2.5">
                            <svg className={`w-4 h-4 flex-shrink-0 mt-0.5 ${isSignature ? 'text-[#9B8048]' : 'text-[#C84B31]'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                            </svg>
                            <span className={`text-sm leading-snug ${isBusiness ? 'text-white/85' : 'text-[#111828]/85'}`}>{f}</span>
                          </li>
                        ))}
                        {plan.features.length > 5 && (
                          <li className={`text-xs font-semibold pl-6 ${isSignature ? 'text-[#9B8048]' : 'text-[#C84B31]'}`}>
                            + {plan.features.length - 5} fonctionnalité{plan.features.length - 5 > 1 ? 's' : ''} supplémentaire{plan.features.length - 5 > 1 ? 's' : ''}
                          </li>
                        )}
                      </ul>

                      <div className="flex-1" aria-hidden="true" />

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
                        {plan.cta}
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                        </svg>
                      </Link>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="mt-10 text-center">
              <Link
                href="/tarifs"
                className="inline-flex items-center gap-2 text-[#111828] font-semibold text-sm border border-[#F7F8FA] bg-[#F7F8FA] px-6 py-3 rounded-xl hover:bg-[#111828] hover:text-white hover:border-[#111828] transition-all"
              >
                Comparer tous les plans en détail
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </Link>
            </div>
          </div>
        </section>


        {/* ═══════════════════════════════════
            FAQ
        ═══════════════════════════════════ */}
        <FAQSection />


        {/* ═══════════════════════════════════
            CTA FINAL — Terracotta (différent du footer navy)
        ═══════════════════════════════════ */}
        <section className="py-28 px-5 sm:px-8 bg-[#C84B31] relative overflow-hidden" aria-label="Appel à l'action final">
          <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
            <div className="absolute top-0 right-0 w-96 h-96 rounded-full bg-white opacity-[0.06] blur-3xl" />
            <div className="absolute bottom-0 left-1/3 w-72 h-72 rounded-full bg-white opacity-[0.04] blur-3xl" />
          </div>

          <div className="max-w-3xl mx-auto text-center relative z-10">
            <div className="reveal mx-auto mb-8 h-[3px] w-12 rounded-full bg-white/60" />
            <h2 className="reveal delay-100 font-playfair text-4xl sm:text-5xl lg:text-6xl font-normal italic text-white leading-tight mb-6">
              &ldquo;Votre restaurant<br />mérite mieux.&rdquo;
            </h2>
            <p className="reveal delay-200 text-white/85 text-base sm:text-lg leading-relaxed mb-10 max-w-lg mx-auto">
              Rejoignez les restaurants qui encaissent plus vite, servent mieux et dorment plus tranquilles.
              30 minutes de démo gratuites et pas d'engagement.
            </p>
            <div className="reveal delay-300 flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/demo"
                className="btn-arrow inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-xl text-base font-semibold bg-white text-[#C84B31] hover:bg-[#FBE8E4] transition-all duration-200"
              >
                Demander une démo gratuite
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </Link>
              <Link
                href="/contact"
                className="btn-outline-white inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-base font-medium"
              >
                Nous contacter
              </Link>
            </div>
            <p className="reveal delay-400 mt-6 text-white/70 text-xs">
              Nous vous rappelons dans les 24 heures · Aucun engagement · Installation en 20 minutes
            </p>
          </div>
        </section>
      </main>

      <Footer />
    </>
  )
}
