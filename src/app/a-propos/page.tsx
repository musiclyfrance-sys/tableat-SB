import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import Navbar from '@/components/landing/Navbar'
import Footer from '@/components/landing/Footer'
import ScrollRevealInit from '@/components/landing/ScrollRevealInit'

export const metadata: Metadata = {
  title: 'À propos · Tableat',
  description:
    'Découvrez l\'histoire de Tableat, le logiciel de commande QR pour restaurants au Maroc.',
  alternates: { canonical: 'https://tableat.ma/a-propos' },
}

/* ─── Value cards data ─────────────────────────── */

const values = [
  {
    title: 'Simplicité',
    desc: 'Si votre équipe ne comprend pas en 5 minutes, c\'est notre problème, pas le leur.',
  },
  {
    title: 'Fiabilité',
    desc: 'Votre restaurant ne peut pas se permettre d\'avoir une panne en plein service. Nous non plus.',
  },
  {
    title: 'Proximité',
    desc: 'On parle darija et on comprend vos contraintes. Un support avec de vraies personnes derrière et disponibles 7j/7.',
  },
]

const steps = [
  {
    num: '01',
    title: 'On installe Tableat dans votre restaurant',
    desc: 'On crée votre compte, on importe votre menu, on configure vos tables. Ça prend moins d\'une journée. Vous n\'avez rien à faire.',
  },
  {
    num: '02',
    title: 'Vos clients scannent le QR code',
    desc: 'Chaque table a son QR code unique. Le client scanne avec son téléphone, voit votre menu en français, arabe ou anglais, et commande directement.',
  },
  {
    num: '03',
    title: 'La commande arrive en cuisine et chez votre serveur',
    desc: 'En temps réel. Votre cuisine voit la commande, votre serveur reçoit une alerte. Plus besoin de courir entre les tables et la cuisine.',
  },
  {
    num: '04',
    title: 'Le client paye, vous encaissez',
    desc: 'Le client paye en ligne, espèces ou TPE. La transaction est enregistrée automatiquement dans votre rapport de caisse.',
  },
]

const beliefs = [
  {
    title: 'Le restaurateur d\'abord',
    desc: 'On construit chaque fonctionnalité en se demandant si elle facilite la vie du gérant, du serveur ou du cuisinier.',
  },
  {
    title: 'La simplicité comme standard',
    desc: 'Un outil compliqué est un outil inutile. On enlève, on simplifie, on clarifie.',
  },
  {
    title: 'Le long terme',
    desc: 'Notre seul revenu, c\'est votre abonnement. Vous savez ce que vous payez. On sait ce qu\'on doit mériter.',
  },
  {
    title: 'La transparence',
    desc: 'Nos tarifs sont affichés. Pas de commissions cachées, pas de frais surprise.',
  },
]

const stats = [
  {
    label: 'Un support de proximité',
    value: 'Une équipe basée au Maroc, en darija et français',
  },
  {
    label: 'Un seul objectif',
    value: 'Simplifier votre service',
  },
  {
    label: 'Fait au Maroc 🇲🇦',
    value: '100% local',
  },
]

/* ─── Page ─────────────────────────────────────── */

export default function AProposPage() {
  return (
    <>
      <ScrollRevealInit />
      <Navbar />

      <main>

        {/* ── 1. Hero ──────────────────────────────── */}
        <section className="bg-[#111828] pt-32 pb-24 px-6">
          <div className="max-w-3xl mx-auto text-center">
            <span className="reveal inline-block text-sm font-semibold tracking-widest uppercase text-[#C84B31] mb-5">
              À propos
            </span>
            <h1
              className="reveal font-playfair text-4xl md:text-5xl lg:text-6xl font-bold text-white leading-tight mt-2 mb-8"
              data-delay="100"
            >
              Donner aux restaurateurs marocains les outils qu'ils méritent.
            </h1>
            <p
              className="reveal text-lg md:text-xl text-white/70 leading-relaxed max-w-2xl mx-auto"
              data-delay="200"
            >
              Tableat est né d'une observation simple : les restaurateurs passent trop de temps
              à gérer et pas assez à accueillir. On a voulu changer ça.
            </p>
          </div>
        </section>

        {/* ── 2. Mission ───────────────────────────── */}
        <section className="bg-white py-24 px-6">
          <div className="max-w-6xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-16 items-start">

              {/* Left: heading + body */}
              <div className="lg:sticky lg:top-28">
                <h2 className="reveal font-playfair text-4xl md:text-5xl font-bold text-[#111828] leading-tight mb-8">
                  Notre mission
                </h2>
                <p className="reveal text-[#99A1AF] text-lg leading-relaxed" data-delay="100">
                  Rendre les outils digitaux accessibles à tous les restaurateurs du Maroc,
                  du petit café de quartier au grand restaurant de la ville. Sans jargon,
                  sans formation longue, sans investissement lourd.
                </p>
              </div>

              {/* Right: 3 value cards */}
              <div className="flex flex-col gap-5">
                {values.map(({ title, desc }, i) => (
                  <div
                    key={title}
                    className="reveal card-lift bg-[#F7F8FA] rounded-2xl shadow-sm p-7 border border-black/[0.05]"
                    data-delay={String(100 + i * 120)}
                  >
                    <h3 className="font-semibold text-[#111828] text-base mb-2">{title}</h3>
                    <p className="text-[#99A1AF] text-sm leading-relaxed">{desc}</p>
                  </div>
                ))}
              </div>

            </div>
          </div>
        </section>

        {/* ── 3. Comment ça marche ─────────────────── */}
        <section className="bg-[#F7F8FA] py-24 px-6">
          <div className="max-w-3xl mx-auto">

            {/* Heading */}
            <div className="text-center mb-16">
              <h2 className="reveal font-playfair text-3xl md:text-4xl font-bold text-[#111828] leading-snug">
                Comment fonctionne Tableat ?
              </h2>
            </div>

            {/* Vertical timeline */}
            <div className="relative">
              {/* Connecting line */}
              <div
                className="absolute left-6 top-8 bottom-8 w-px bg-[#C84B31]/20"
                aria-hidden="true"
              />

              <ol className="flex flex-col gap-12">
                {steps.map(({ num, title, desc }, i) => (
                  <li
                    key={num}
                    className="reveal relative flex gap-7"
                    data-delay={String(i * 150)}
                  >
                    {/* Number bubble */}
                    <div className="shrink-0 w-12 h-12 rounded-full bg-[#C84B31] text-white flex items-center justify-center font-bold text-sm z-10">
                      {num}
                    </div>

                    {/* Content */}
                    <div className="pt-2.5">
                      <h3 className="font-semibold text-[#111828] text-base mb-2">{title}</h3>
                      <p className="text-[#99A1AF] text-sm leading-relaxed">{desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

          </div>
        </section>

        {/* ── 4. Story — Pourquoi le Maroc ? ───────── */}
        <section className="bg-white py-24 px-6">
          <div className="max-w-6xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-16 items-center">

              {/* Left: visuel "Pourquoi le Maroc ?" */}
              <div
                className="reveal from-left rounded-2xl overflow-hidden aspect-[4/3] relative shadow-xl"
                data-delay="0"
              >
                <Image
                  src="/visuals/pourquoi-le-maroc.jpg"
                  alt="Pourquoi Tableat est fait au Maroc"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>

              {/* Right: text */}
              <div>
                <h2
                  className="reveal font-playfair text-3xl md:text-4xl font-bold text-[#111828] leading-snug mb-6"
                  data-delay="100"
                >
                  Pourquoi le Maroc ?
                </h2>
                <p
                  className="reveal text-[#99A1AF] text-lg leading-relaxed mb-10"
                  data-delay="200"
                >
                  Des centaines de milliers de restaurants marocains tournent chaque jour sans aucun outil
                  numérique vraiment adapté. Les solutions disponibles ont été conçues pour l'Europe ou
                  l'Amérique du Nord, dans des marchés qui n'ont rien à voir avec le Maroc. On a voulu
                  changer ça en construisant quelque chose qui rivalise avec les meilleures solutions mondiales
                  tout en étant pensé entièrement pour la réalité marocaine. L'arabe est natif dans le menu,
                  le cash est un vrai mode de paiement et le support parle votre langue.
                </p>

                {/* Stat bar */}
                <div className="reveal grid grid-cols-1 sm:grid-cols-3 gap-px bg-black/[0.06] rounded-2xl overflow-hidden border border-black/[0.06]" data-delay="300">
                  {stats.map(({ label, value }) => (
                    <div
                      key={label}
                      className="bg-white px-5 py-5 first:rounded-l-2xl last:rounded-r-2xl sm:[&:not(:first-child):not(:last-child)]:rounded-none"
                    >
                      <p className="text-xs font-semibold text-[#99A1AF] uppercase tracking-wider mb-1.5">
                        {label}
                      </p>
                      <p className="text-sm font-semibold text-[#111828] leading-snug">{value}</p>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* ── 5. Team values ───────────────────────── */}
        <section className="bg-[#F7F8FA] py-24 px-6">
          <div className="max-w-5xl mx-auto">

            {/* Heading */}
            <div className="text-center mb-14">
              <h2 className="reveal font-playfair text-3xl md:text-4xl font-bold text-[#111828] leading-snug">
                Ce qu'on croit vraiment
              </h2>
            </div>

            {/* 2×2 grid */}
            <div className="grid sm:grid-cols-2 gap-6">
              {beliefs.map(({ title, desc }, i) => (
                <div
                  key={title}
                  className="reveal card-lift bg-white rounded-2xl p-8 border border-black/[0.05] shadow-sm"
                  data-delay={String(100 + i * 100)}
                >
                  <div className="w-1 h-8 bg-[#C84B31] rounded-full mb-5" aria-hidden="true" />
                  <h3 className="font-semibold text-[#111828] text-base mb-3">{title}</h3>
                  <p className="text-[#99A1AF] text-sm leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>

          </div>
        </section>

        {/* ── 6. CTA final (terracotta — distinct du footer navy) ─────── */}
        <section className="bg-[#C84B31] py-24 px-6 relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
            <div className="absolute top-0 right-0 w-96 h-96 rounded-full bg-white opacity-[0.06] blur-3xl" />
          </div>
          <div className="max-w-3xl mx-auto text-center relative z-10">
            <h2
              className="reveal font-playfair text-3xl md:text-4xl lg:text-5xl font-bold italic text-white leading-tight mb-6"
            >
              Envie de nous parler ?
            </h2>
            <p
              className="reveal text-white/85 text-lg mb-10"
              data-delay="100"
            >
              Demandez une démo. 30 minutes pour voir si Tableat correspond à votre restaurant.
            </p>
            <div
              className="reveal flex flex-col sm:flex-row gap-4 justify-center"
              data-delay="200"
            >
              <Link
                href="/demo"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-base font-semibold bg-white text-[#C84B31] hover:bg-[#FBE8E4] transition-all duration-200"
              >
                Demander une démo
                <svg
                  className="w-4 h-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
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
