import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Mentions légales — Tableat',
  description: 'Mentions légales de tableat.ma',
  alternates: { canonical: 'https://tableat.ma/mentions-legales' },
}

export default function MentionsLegalesPage() {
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
          Mentions légales
        </h1>

        <div className="prose prose-slate max-w-none space-y-10">

          {/* Éditeur du site */}
          <section>
            <h2 className="text-xl font-bold text-[#111828] mb-3 pb-2 border-b border-[#F7F8FA]">
              Éditeur du site
            </h2>
            <p className="text-[#99A1AF] leading-relaxed">
              <strong className="text-[#111828]">Tableat</strong><br />
              Rabat, Maroc<br />
              E-mail :{' '}
              <a
                href="mailto:contact@tableat.ma"
                className="text-[#C84B31] hover:underline"
              >
                contact@tableat.ma
              </a>
            </p>
          </section>

          {/* Hébergement */}
          <section>
            <h2 className="text-xl font-bold text-[#111828] mb-3 pb-2 border-b border-[#F7F8FA]">
              Hébergement
            </h2>
            <p className="text-[#99A1AF] leading-relaxed">
              <strong className="text-[#111828]">Vercel Inc.</strong><br />
              340 Pine Street, Suite 1800<br />
              San Francisco, CA 94104<br />
              États-Unis
            </p>
          </section>

          {/* Propriété intellectuelle */}
          <section>
            <h2 className="text-xl font-bold text-[#111828] mb-3 pb-2 border-b border-[#F7F8FA]">
              Propriété intellectuelle
            </h2>
            <p className="text-[#99A1AF] leading-relaxed">
              Le contenu du site tableat.ma (textes, images, logos, code) est protégé par le droit d&apos;auteur.
              Toute reproduction sans autorisation est interdite.
            </p>
          </section>

          {/* Contact */}
          <section>
            <h2 className="text-xl font-bold text-[#111828] mb-3 pb-2 border-b border-[#F7F8FA]">
              Contact
            </h2>
            <p className="text-[#99A1AF] leading-relaxed">
              Pour toute question relative au site, vous pouvez nous contacter à l&apos;adresse :{' '}
              <a
                href="mailto:contact@tableat.ma"
                className="text-[#C84B31] hover:underline"
              >
                contact@tableat.ma
              </a>
            </p>
          </section>

        </div>
      </div>
    </main>
  )
}
