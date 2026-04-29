import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Conditions générales de vente — Tableat',
  description: 'Conditions générales de vente de la plateforme Tableat (tableat.ma)',
  alternates: { canonical: 'https://tableat.ma/cgv' },
}

export default function CGVPage() {
  return (
    <main className="min-h-screen bg-white py-16 px-6">
      <div className="max-w-3xl mx-auto">
        {/* Back link */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-[#99A1AF] hover:text-[#111828] transition-colors mb-12"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 12H5M12 5l-7 7 7 7" />
          </svg>
          Retour à l&apos;accueil
        </Link>

        <h1 className="font-playfair text-3xl md:text-4xl font-bold text-[#111828] mb-10">
          Conditions générales de vente
        </h1>

        <div className="space-y-10">

          {/* Objet */}
          <section>
            <h2 className="text-xl font-bold text-[#111828] mb-3 pb-2 border-b border-[#F7F8FA]">
              Objet
            </h2>
            <p className="text-[#99A1AF] leading-relaxed">
              Les présentes CGV régissent l&apos;utilisation de la plateforme Tableat (tableat.ma)
              et la souscription aux offres.
            </p>
          </section>

          {/* Offres et tarifs */}
          <section>
            <h2 className="text-xl font-bold text-[#111828] mb-3 pb-2 border-b border-[#F7F8FA]">
              Offres et tarifs
            </h2>
            <p className="text-[#99A1AF] leading-relaxed">
              Les tarifs sont indiqués en MAD TTC par mois. Tableat se réserve le droit de modifier
              ses tarifs avec un préavis de 30 jours communiqué par e-mail à l&apos;adresse renseignée
              lors de l&apos;inscription.
            </p>
          </section>

          {/* Résiliation */}
          <section>
            <h2 className="text-xl font-bold text-[#111828] mb-3 pb-2 border-b border-[#F7F8FA]">
              Résiliation
            </h2>
            <p className="text-[#99A1AF] leading-relaxed">
              Le client peut résilier à tout moment depuis son dashboard ou en contactant{' '}
              <a
                href="mailto:contact@tableat.ma"
                className="text-[#C84B31] hover:underline"
              >
                contact@tableat.ma
              </a>
              . L&apos;abonnement reste actif jusqu&apos;à la fin de la période en cours. Aucun
              remboursement au prorata n&apos;est effectué.
            </p>
          </section>

          {/* Responsabilité */}
          <section>
            <h2 className="text-xl font-bold text-[#111828] mb-3 pb-2 border-b border-[#F7F8FA]">
              Responsabilité
            </h2>
            <p className="text-[#99A1AF] leading-relaxed">
              Tableat met tout en œuvre pour assurer la disponibilité du service (objectif 99,9 %
              pour les plans Signature). Tableat ne saurait être tenu responsable des interruptions
              liées à des tiers (hébergeur, opérateurs).
            </p>
          </section>

          {/* Droit applicable */}
          <section>
            <h2 className="text-xl font-bold text-[#111828] mb-3 pb-2 border-b border-[#F7F8FA]">
              Droit applicable
            </h2>
            <p className="text-[#99A1AF] leading-relaxed">
              Droit marocain. Tout litige sera soumis à la juridiction compétente de Rabat, Maroc.
            </p>
          </section>

        </div>
      </div>
    </main>
  )
}
