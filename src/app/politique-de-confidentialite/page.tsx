import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Politique de confidentialité — Tableat',
  description: 'Politique de confidentialité et protection des données personnelles de tableat.ma',
  alternates: { canonical: 'https://tableat.ma/politique-de-confidentialite' },
}

export default function PolitiqueConfidentialitePage() {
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
          Politique de confidentialité
        </h1>

        <div className="space-y-10">

          {/* Données collectées */}
          <section>
            <h2 className="text-xl font-bold text-[#111828] mb-3 pb-2 border-b border-[#F7F8FA]">
              Données collectées
            </h2>
            <p className="text-[#99A1AF] leading-relaxed">
              Dans le cadre du formulaire de démo, Tableat collecte les informations suivantes :
              nom, prénom, adresse e-mail, numéro de téléphone et nom du restaurant.
              Ces données sont saisies volontairement par l&apos;utilisateur.
            </p>
          </section>

          {/* Utilisation */}
          <section>
            <h2 className="text-xl font-bold text-[#111828] mb-3 pb-2 border-b border-[#F7F8FA]">
              Utilisation des données
            </h2>
            <p className="text-[#99A1AF] leading-relaxed">
              Les données collectées sont utilisées uniquement pour vous contacter et vous présenter
              notre offre. Elles ne sont jamais revendues ni partagées avec des tiers à des fins
              commerciales.
            </p>
          </section>

          {/* Conservation */}
          <section>
            <h2 className="text-xl font-bold text-[#111828] mb-3 pb-2 border-b border-[#F7F8FA]">
              Conservation des données
            </h2>
            <p className="text-[#99A1AF] leading-relaxed">
              Vos données sont conservées pendant 12 mois après votre dernière interaction avec
              Tableat. Passé ce délai, elles sont supprimées de nos systèmes.
            </p>
          </section>

          {/* Vos droits */}
          <section>
            <h2 className="text-xl font-bold text-[#111828] mb-3 pb-2 border-b border-[#F7F8FA]">
              Vos droits
            </h2>
            <p className="text-[#99A1AF] leading-relaxed">
              Conformément à la réglementation applicable, vous disposez d&apos;un droit d&apos;accès,
              de rectification et de suppression de vos données personnelles. Pour exercer ces droits,
              contactez-nous à :{' '}
              <a
                href="mailto:contact@tableat.ma"
                className="text-[#C84B31] hover:underline"
              >
                contact@tableat.ma
              </a>
            </p>
          </section>

          {/* Cookies */}
          <section>
            <h2 className="text-xl font-bold text-[#111828] mb-3 pb-2 border-b border-[#F7F8FA]">
              Cookies
            </h2>
            <p className="text-[#99A1AF] leading-relaxed">
              Nous utilisons des cookies techniques nécessaires au fonctionnement du site.
              Aucun cookie publicitaire ou de tracking tiers n&apos;est utilisé sur tableat.ma.
            </p>
          </section>

        </div>
      </div>
    </main>
  )
}
