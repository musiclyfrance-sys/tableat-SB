import Image from 'next/image'

export default function Footer() {
  return (
    <footer className="bg-[#111828] text-[#99A1AF] py-16 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
          {/* Logo + description */}
          <div className="md:col-span-2">
            <Image src="/logo-white.svg" alt="Tableat" width={130} height={36} className="mb-4" />
            <p className="text-sm leading-relaxed max-w-sm">
              Le menu QR et système de commande à table pour les restaurants marocains.
              Sans application à télécharger.
            </p>
          </div>

          {/* Produit */}
          <div>
            <p className="text-white text-sm font-semibold mb-4">Produit</p>
            <ul className="flex flex-col gap-2.5 text-sm">
              <li><a href="#comment-ca-marche" className="hover:text-white transition-colors">Comment ça marche</a></li>
              <li><a href="#fonctionnalites" className="hover:text-white transition-colors">Fonctionnalités</a></li>
              <li><a href="#tarifs" className="hover:text-white transition-colors">Tarifs</a></li>
              <li><a href="#demo" className="hover:text-white transition-colors">Demander une démo</a></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <p className="text-white text-sm font-semibold mb-4">Contact</p>
            <ul className="flex flex-col gap-2.5 text-sm">
              <li>contact@tableat.ma</li>
              <li>Casablanca, Maroc</li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <p>© {new Date().getFullYear()} Tableat. Tous droits réservés.</p>
          <div className="flex gap-6">
            <a href="/mentions-legales" className="hover:text-white transition-colors">Mentions légales</a>
            <a href="/confidentialite" className="hover:text-white transition-colors">Confidentialité</a>
          </div>
        </div>
      </div>
    </footer>
  )
}
