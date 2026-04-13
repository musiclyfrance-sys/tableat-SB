export default function Hero() {
  return (
    <section className="pt-32 pb-20 px-6 bg-white">
      <div className="max-w-6xl mx-auto">
        <div className="max-w-3xl">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-full px-4 py-1.5 text-sm text-gray-600 mb-8">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            Disponible au Maroc — Casablanca, Marrakech, Agadir, Rabat
          </div>

          {/* Titre principal */}
          <h1 className="text-5xl md:text-6xl font-bold tracking-tight text-gray-900 leading-[1.1] mb-6">
            Le menu QR qui fait
            <br />
            <span className="text-gray-400">commander à votre place.</span>
          </h1>

          {/* Sous-titre */}
          <p className="text-xl text-gray-500 leading-relaxed mb-10 max-w-2xl">
            Vos clients scannent, commandent et paient depuis leur téléphone.
            Votre équipe reçoit les commandes en temps réel.
            Aucune application à télécharger.
          </p>

          {/* CTA */}
          <div className="flex flex-col sm:flex-row gap-4">
            <a
              href="#demo"
              className="inline-flex items-center justify-center bg-gray-900 text-white px-8 py-4 rounded-xl text-base font-medium hover:bg-gray-700 transition-colors"
            >
              Demander une démo gratuite
              <svg className="ml-2 w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </a>
            <a
              href="#comment-ca-marche"
              className="inline-flex items-center justify-center border border-gray-200 text-gray-700 px-8 py-4 rounded-xl text-base font-medium hover:bg-gray-50 transition-colors"
            >
              Voir comment ça marche
            </a>
          </div>

          {/* Preuve sociale */}
          <p className="mt-8 text-sm text-gray-400">
            Conçu pour les restaurants, cafés et hôtels mid/haut de gamme · Prêt pour la World Cup 2030
          </p>
        </div>

        {/* Mockup dashboard */}
        <div className="mt-16 relative rounded-2xl bg-gray-900 overflow-hidden shadow-2xl">
          <div className="bg-gray-800 px-4 py-3 flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-400" />
            <div className="w-3 h-3 rounded-full bg-yellow-400" />
            <div className="w-3 h-3 rounded-full bg-green-400" />
            <span className="ml-4 text-xs text-gray-400">app.tableat.ma — Dashboard restaurant</span>
          </div>
          <div className="p-8 grid grid-cols-3 gap-4 min-h-[300px]">
            {/* Plan de salle simulé */}
            <div className="col-span-2 bg-gray-800 rounded-xl p-6">
              <p className="text-gray-400 text-xs font-medium uppercase tracking-wider mb-4">Plan de salle</p>
              <div className="grid grid-cols-4 gap-3">
                {[
                  { label: 'T1', color: 'bg-green-500', status: 'En cours' },
                  { label: 'T2', color: 'bg-gray-600', status: 'Libre' },
                  { label: 'T3', color: 'bg-orange-500', status: 'À servir' },
                  { label: 'T4', color: 'bg-red-500', status: 'Cash' },
                  { label: 'T5', color: 'bg-green-500', status: 'En cours' },
                  { label: 'T6', color: 'bg-gray-600', status: 'Libre' },
                  { label: 'T7', color: 'bg-gray-600', status: 'Libre' },
                  { label: 'T8', color: 'bg-green-500', status: 'En cours' },
                ].map((t) => (
                  <div key={t.label} className="flex flex-col items-center gap-1">
                    <div className={`w-10 h-10 ${t.color} rounded-lg flex items-center justify-center text-white text-xs font-bold`}>
                      {t.label}
                    </div>
                    <span className="text-gray-500 text-xs">{t.status}</span>
                  </div>
                ))}
              </div>
            </div>
            {/* Commandes en cours */}
            <div className="bg-gray-800 rounded-xl p-6">
              <p className="text-gray-400 text-xs font-medium uppercase tracking-wider mb-4">Commandes</p>
              <div className="flex flex-col gap-3">
                {[
                  { table: 'T1', plat: 'Tajine agneau', time: '5 min' },
                  { table: 'T5', plat: 'Couscous royal', time: '12 min' },
                  { table: 'T8', plat: 'Pastilla', time: '18 min' },
                ].map((c, i) => (
                  <div key={i} className="flex items-center justify-between bg-gray-700 rounded-lg px-3 py-2">
                    <div>
                      <p className="text-white text-xs font-medium">{c.plat}</p>
                      <p className="text-gray-400 text-xs">{c.table}</p>
                    </div>
                    <span className="text-green-400 text-xs">{c.time}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
